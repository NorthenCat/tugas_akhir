import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { compareKKData, ComparisonResult } from '@/lib/compare'
import { extractKKData } from '@/lib/ai'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { manualId, imageFile, filename, model } = body

    let aiData: Record<string, unknown> = {}
    let timings = {
      waktuUpload: 0,
      waktuOCR: 0,
      waktuAI: 0,
      waktuTotalAI: 0,
    }

    if (imageFile) {
      const { processOCR } = await import('@/lib/ocr')
      const { extractKKData: extractData } = await import('@/lib/ai')

      const uploadStart = Date.now()
      const buffer = Buffer.from(imageFile, 'base64')
      const { result, timeMs: ocrTime } = await processOCR(buffer, filename || 'image.jpg')

      const ocrText = result.ParsedResults?.[0]?.ParsedText || result.text || ''
      const { data, timeMs: aiTime } = await extractData(ocrText, filename || 'image.jpg', model || 'gpt-5.4')

      const uploadTime = Date.now() - uploadStart
      timings = {
        waktuUpload: uploadTime,
        waktuOCR: ocrTime,
        waktuAI: aiTime,
        waktuTotalAI: uploadTime + ocrTime + aiTime,
      }

      aiData = data as unknown as Record<string, unknown>
    }

    const kk = await prisma.kKU.findUnique({
      where: { id: manualId },
      include: { anggotaKeluarga: true },
    })

    if (!kk) {
      return NextResponse.json({ error: 'KK not found' }, { status: 404 })
    }

    const manualData = {
      namaKepalaKeluarga: kk.namaKepalaKeluarga,
      noKK: kk.noKK,
      kkDisahkanTanggal: kk.kkDisahkanTanggal,
      alamat: kk.alamat,
      rt: kk.rt,
      rw: kk.rw,
      kodePos: kk.kodePos,
      desaKelurahan: kk.desaKelurahan,
      kecamatan: kk.kecamatan,
      kabupatenKota: kk.kabupatenKota,
      provinsi: kk.provinsi,
      anggota: kk.anggotaKeluarga,
    }

    const comparison: ComparisonResult = compareKKData(manualData as Record<string, unknown>, aiData as Record<string, unknown>)

    return NextResponse.json({
      success: true,
      manual: manualData,
      ai: aiData,
      timings,
      comparison,
      waktuInput: kk.waktuInput,
    })
  } catch (error) {
    console.error('Error comparing:', error)
    return NextResponse.json({ error: 'Failed to compare' }, { status: 500 })
  }
}