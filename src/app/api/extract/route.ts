import { NextRequest, NextResponse } from 'next/server'
import { processOCR } from '@/lib/ocr'
import { extractKKData, ExtractedKK } from '@/lib/ai'
import { prisma } from '@/lib/prisma'
import { compareOCRtoManual, compareKKData } from '@/lib/compare'

interface ModelResult {
  timings: { waktuUpload: number; waktuOCR: number; waktuAI: number; waktuTotalAI: number }
  data: ExtractedKK | null
  error?: string
  cer?: number
  wer?: number
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const modelsParam = formData.get('models') as string
    const sessionId = formData.get('sessionId') as string | null

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    const models = modelsParam ? JSON.parse(modelsParam) : ['gpt-4o-mini']
    if (!Array.isArray(models)) {
      return NextResponse.json({ error: 'Invalid models format' }, { status: 400 })
    }

    const uploadStart = Date.now()
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const uploadTime = Date.now() - uploadStart

    const { result: ocrResult, timeMs: ocrTime } = await processOCR(buffer, file.name)

    const ocrText =
      ocrResult.ParsedResults?.[0]?.ParsedText || ocrResult.text || ''

    // Even if no text found, we still return results with errors for each model
    // This allows the UI to show the error properly instead of a 400
    
    const results: Record<string, ModelResult> = {}

    let bestModel = models[0]
    let bestResult = null
    let bestAiTime = Infinity

    // If OCR returned text, process each model
    if (ocrText.trim()) {
      for (const model of models) {
        try {
          const { data: extractedData, timeMs: aiTime, error: extractError } = await extractKKData(
            ocrText,
            file.name,
            model
          )

          if (extractError) {
            console.warn(`[Extract] Model ${model} returned error: ${extractError}`)
            results[model] = {
              timings: { waktuUpload: uploadTime, waktuOCR: ocrTime, waktuAI: aiTime, waktuTotalAI: uploadTime + ocrTime + aiTime },
              data: null,
              error: extractError,
            }
            continue
          }

          const totalAITime = uploadTime + ocrTime + aiTime

          results[model] = {
            timings: {
              waktuUpload: uploadTime,
              waktuOCR: ocrTime,
              waktuAI: aiTime,
              waktuTotalAI: totalAITime,
            },
            data: extractedData.isKK ? extractedData : null,
          }

          if (extractedData.isKK && aiTime < bestAiTime) {
            bestAiTime = aiTime
            bestModel = model
            bestResult = extractedData
          }
        } catch (modelError: unknown) {
          const errMsg = modelError instanceof Error ? modelError.message : String(modelError)
          const isQuotaError = errMsg.includes('quota') || errMsg.includes('insufficient')
          
          console.error(`Error processing model ${model}:`, modelError)
          results[model] = {
            timings: { waktuUpload: uploadTime, waktuOCR: ocrTime, waktuAI: 0, waktuTotalAI: 0 },
            data: null,
            error: isQuotaError ? 'Kuota API habis. Cek billing di OpenAI.' : 'Gagal proses model',
          }
        }
      }
    } else {
      // No OCR text - return errors for all models
      for (const model of models) {
        results[model] = {
          timings: { waktuUpload: uploadTime, waktuOCR: ocrTime, waktuAI: 0, waktuTotalAI: 0 },
          data: null,
          error: 'Tidak ada teks di gambar. Pastikan gambar jelas.',
        }
      }
    }

    // Build manual context for CER/WER computation (preserve ground truth, never overwrite)
    let manualRecord: Record<string, unknown> | null = null
    if (sessionId) {
      const existing = await prisma.kKU.findUnique({
        where: { id: sessionId },
        include: { anggotaKeluarga: true },
      })
      if (existing) {
        manualRecord = {
          namaKepalaKeluarga: existing.namaKepalaKeluarga,
          noKK: existing.noKK,
          kkDisahkanTanggal: existing.kkDisahkanTanggal,
          alamat: existing.alamat,
          rt: existing.rt,
          rw: existing.rw,
          kodePos: existing.kodePos,
          desaKelurahan: existing.desaKelurahan,
          kecamatan: existing.kecamatan,
          kabupatenKota: existing.kabupatenKota,
          provinsi: existing.provinsi,
          anggotaKeluarga: existing.anggotaKeluarga,
        }
      }
    }

    // Compute OCR vs Manual CER/WER (independent of AI extraction quality)
    let cerOCR = 0
    let werOCR = 0
    if (manualRecord && ocrText.trim()) {
      const ocrCmp = compareOCRtoManual(ocrText, manualRecord)
      cerOCR = ocrCmp.cer
      werOCR = ocrCmp.wer
    }

    // Compute per-model CER/WER (AI vs Manual)
    let bestCerAI = 0
    let bestWerAI = 0
    if (manualRecord) {
      for (const model of Object.keys(results)) {
        const r = results[model]
        if (!r.data) continue
        const aiRecord = {
          namaKepalaKeluarga: r.data.NamaKepalaKeluarga,
          noKK: r.data.NoKK,
          kkDisahkanTanggal: r.data.KKDisahkanTanggal,
          alamat: r.data.Alamat,
          rt: r.data.RT,
          rw: r.data.RW,
          kodePos: r.data.KodePos,
          desaKelurahan: r.data.DesaKelurahan,
          kecamatan: r.data.Kecamatan,
          kabupatenKota: r.data.KabupatenKota,
          provinsi: r.data.Provinsi,
          AnggotaKeluarga: r.data.AnggotaKeluarga,
        }
        const cmp = compareKKData(manualRecord, aiRecord as Record<string, unknown>)
        r.cer = cmp.cer
        r.wer = cmp.wer
        if (model === bestModel) {
          bestCerAI = cmp.cer
          bestWerAI = cmp.wer
        }
      }
    }

    // Persist AI artifacts WITHOUT overwriting manual ground truth
    if (sessionId) {
      await prisma.kKU.update({
        where: { id: sessionId },
        data: {
          waktuUpload: uploadTime,
          waktuOCR: ocrTime,
          waktuAI: bestResult ? bestAiTime : null,
          waktuTotalAI: bestResult ? uploadTime + ocrTime + bestAiTime : null,
          modelAI: bestResult ? bestModel : null,
          aiResult: bestResult ? JSON.stringify(bestResult) : null,
          ocrText: ocrText || null,
          cerOCR: manualRecord ? cerOCR : null,
          werOCR: manualRecord ? werOCR : null,
          cerAI: bestResult && manualRecord ? bestCerAI : null,
          werAI: bestResult && manualRecord ? bestWerAI : null,
        },
      })
    }

    return NextResponse.json({
      success: true,
      results,
      bestModel,
      ocrText,
      metrics: {
        cerOCR,
        werOCR,
        cerAI: bestCerAI,
        werAI: bestWerAI,
      },
    })
  } catch (error) {
    console.error('Error processing KK:', error)
    console.error('Error details:', error instanceof Error ? error.stack : String(error))
    return NextResponse.json(
      { error: 'Failed to process KK', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}