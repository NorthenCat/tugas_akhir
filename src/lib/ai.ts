import OpenAI from 'openai'
import { prisma } from './prisma'

let openaiClient: OpenAI | null = null

async function getOpenAIClient() {
  if (!openaiClient) {
    const settings = await prisma.settings.findUnique({
      where: { id: 'default' },
    })
    if (!settings?.openaiApiKey) {
      throw new Error('OpenAI API key not configured')
    }
    openaiClient = new OpenAI({ apiKey: settings.openaiApiKey })
  }
  return openaiClient
}

export async function getAvailableModels() {
  const client = await getOpenAIClient()
  const response = await client.models.list()
  
  const models = response.data
    .filter(m => m.id.startsWith('gpt-') || m.id.startsWith('o1') || m.id.startsWith('o3') || m.id.startsWith('o4'))
    .map(m => ({
      id: m.id,
      created: m.created,
    }))
    .sort((a, b) => b.created - a.created)
  
  return models
}

export interface ExtractedKK {
  isKK: boolean
  NamaKepalaKeluarga?: string
  Alamat?: string
  RT?: string
  RW?: string
  KodePos?: string
  DesaKelurahan?: string
  Kecamatan?: string
  KabupatenKota?: string
  Provinsi?: string
  NoKK?: string
  KKDisahkanTanggal?: string
  AnggotaKeluarga?: Array<{
    NamaLengkap: string
    NIK?: string
    JenisKelamin?: string
    TempatLahir?: string
    TanggalLahir?: string
    Agama?: string
    Pendidikan?: string
    JenisPekerjaan?: string
    GolonganDarah?: string
    StatusPerkawinan?: string
    StatusHubunganDalamKeluarga?: string
    Kewarganegaraan?: string
    NoPaspor?: string | null
    NoKITAP?: string | null
    Ayah?: string
    Ibu?: string
  }>
}

async function getSettings() {
  const settings = await prisma.settings.findUnique({
    where: { id: 'default' },
  })
  return settings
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
- Date format: convert Indonesian format to yyyy-mm-dd
- If date unreadable, infer from NIK
- If uncertain, use null

**📎 IMPORTANT:** Return ONLY valid JSON, no other text.`
}

function getDefaultUserPrompt() {
  return `**📌 TUGAS:**
Ekstrak data dari teks hasil OCR Kartu Keluarga di bawah ini.

**📄 HASIL OCR:**
{{OCR_TEXT}}

**📋 TUGASMU:**
1. Periksa apakah ini adalah dokumen KK yang valid
2. Jika valid, ekstrak semua data keluarga
3. Kembalikan dalam format JSON sesuai format yang sudah ditentukan

**⚠️ PENTING:** Kembalikan HANYA JSON valid, tanpa teks lain.`
}

export async function extractKKData(
  ocrText: string,
  filename: string,
  model: string = 'gpt-4o-mini'
): Promise<{ data: ExtractedKK; timeMs: number; error?: string }> {
  const startTime = Date.now()
  
  try {
    const settings = await getSettings()
    const apiKey = settings?.openaiApiKey || process.env.OPENAI_API_KEY
    const systemPrompt = settings?.systemPrompt || getDefaultSystemPrompt()
    const userPromptTemplate = settings?.userPromptTemplate || getDefaultUserPrompt()
    
    if (!apiKey) {
      return { data: { isKK: false, AnggotaKeluarga: [] }, timeMs: 0, error: 'API key tidak tersedia' }
    }
    
    const openai = new OpenAI({
      apiKey: apiKey,
    })
    
    const userPrompt = userPromptTemplate.replace('{{OCR_TEXT}}', ocrText)

    const response = await openai.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `File Name: ${filename}\n\n${userPrompt}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0,
    })

    const timeMs = Date.now() - startTime

    const content = response.choices[0]?.message?.content || '{}'
    const data = JSON.parse(content) as ExtractedKK

    return { data, timeMs }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[AI Extract] Model ${model} error:`, msg)
    if (msg.includes('quota') || msg.includes('insufficient_quota') || msg.includes('429')) {
      return { data: { isKK: false, AnggotaKeluarga: [] }, timeMs: Date.now() - startTime, error: 'Kuota API habis. Cek billing di OpenAI.' }
    }
    if (msg.includes('model_not_found') || msg.includes('does not exist') || msg.includes('Invalid model')) {
      return { data: { isKK: false, AnggotaKeluarga: [] }, timeMs: Date.now() - startTime, error: `Model "${model}" tidak tersedia di akun OpenAI Anda.` }
    }
    if (msg.includes('Incorrect API key') || msg.includes('invalid_api_key')) {
      return { data: { isKK: false, AnggotaKeluarga: [] }, timeMs: Date.now() - startTime, error: 'API key OpenAI tidak valid. Periksa di Settings.' }
    }
    if (msg.includes('JSON')) {
      return { data: { isKK: false, AnggotaKeluarga: [] }, timeMs: Date.now() - startTime, error: 'Response AI bukan JSON valid.' }
    }
    return { data: { isKK: false, AnggotaKeluarga: [] }, timeMs: Date.now() - startTime, error: msg }
  }
}