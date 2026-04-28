import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    let settings = await prisma.settings.findUnique({
      where: { id: 'default' },
    })

    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          id: 'default',
          openaiApiKey: '',
          ocrSpaceApiKey: '',
          systemPrompt: getDefaultSystemPrompt(),
          userPromptTemplate: getDefaultUserPrompt(),
          defaultModel: 'gpt-4o-mini',
        },
      })
    }

    return NextResponse.json({
      success: true,
      openaiApiKey: settings.openaiApiKey || '',
      ocrSpaceApiKey: settings.ocrSpaceApiKey || '',
      systemPrompt: settings.systemPrompt || getDefaultSystemPrompt(),
      userPromptTemplate: settings.userPromptTemplate || getDefaultUserPrompt(),
      defaultModel: settings.defaultModel || 'gpt-4o-mini',
    })
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { openaiApiKey, ocrSpaceApiKey, systemPrompt, userPromptTemplate, defaultModel } = body

    const settings = await prisma.settings.upsert({
      where: { id: 'default' },
      update: {
        openaiApiKey: openaiApiKey || '',
        ocrSpaceApiKey: ocrSpaceApiKey || '',
        systemPrompt: systemPrompt,
        userPromptTemplate: userPromptTemplate,
        defaultModel: defaultModel,
      },
      create: {
        id: 'default',
        openaiApiKey: openaiApiKey || '',
        ocrSpaceApiKey: ocrSpaceApiKey || '',
        systemPrompt: systemPrompt,
        userPromptTemplate: userPromptTemplate,
        defaultModel: defaultModel,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error saving settings:', error)
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 })
  }
}

function getDefaultSystemPrompt() {
  return `**📌 TASK OVERVIEW:**
You will receive raw OCR text from an Indonesian Kartu Keluarga (KK) document. Your task is to extract and return structured data in JSON format.

**📍 Step 1: Check for Valid KK**
If the OCR text does **not** contain a valid KK (no 16-digit NoKK or family member data), return:

\`\`\`
{
  "isKK": false,
  "AnggotaKeluarga": []
}
\`\`\`

**✅ Step 2: If Valid KK, Extract the Data**
If valid, return:

\`\`\`
{
  "isKK": true,
  "NamaKepalaKeluarga": "...",
  "Alamat": "...",
  "RT": "003",
  "RW": "02",
  "KodePos": "12345",
  "DesaKelurahan": "...",
  "Kecamatan": "...",
  "KabupatenKota": "...",
  "Provinsi": "...",
  "NoKK": "16-digit",
  "KKDisahkanTanggal": "yyyy-mm-dd",
  "AnggotaKeluarga": [ { ... }, ... ]
}
\`\`\`

**🧾 Format for Each Family Member:**

\`\`\`
{
  "NamaLengkap": "NAMA LENGKAP",
  "NIK": "16-digit",
  "JenisKelamin": "LAKI-LAKI / PEREMPUAN",
  "TempatLahir": "KOTA",
  "TanggalLahir": "yyyy-mm-dd",
  "Agama": "ISLAM / KRISTEN / DLL",
  "Pendidikan": "SD / SMP / SMA / DLL",
  "JenisPekerjaan": "BURUH / PNS / DLL",
  "GolonganDarah": "A / B / AB / O / TIDAK TAHU",
  "StatusPerkawinan": "BELUM KAWIN / KAWIN / CERAI HIDUP / CERAI MATI",
  "StatusHubunganDalamKeluarga": "KEPALA KELUARGA / ISTRI / ANAK / DLL",
  "Kewarganegaraan": "WNI / WNA",
  "NoPaspor": null,
  "NoKITAP": null,
  "Ayah": "NAMA AYAH",
  "Ibu": "NAMA IBU"
}
\`\`\`

**⚙️ EXTRACTION RULES:**
- NIK and NoKK must be 16 digits numeric, else set to null
- Convert names to UPPER CASE
- Fix common OCR errors: N1K→NIK, T1DAK→TIDAK, SLTP→SMP, SLA→SMA
- Date format: convert印尼 format to yyyy-mm-dd
- If date unreadable, infer from NIK
- If uncertain, use null

**📎 IMPORTANT:** Return ONLY valid JSON, no other text.`
}

function getDefaultUserPrompt() {
  return `**📌 TUGAS:**
Ekstrax data dari teks hasil OCR Kartu Keluarga di bawah ini.

**📄 HASIL OCR:**
{{OCR_TEXT}}

**📋 TUGASMU:**
1. Periksa apakah ini adalah dokumen KK yang valid
2. Jika valid, ekstrak semua data keluarga
3. Kembalikan dalam format JSON sesuai format yang sudah ditentukan

**⚠️ PENTING:** Kembalikan HANYA JSON valid, tanpa teks lain.`
}