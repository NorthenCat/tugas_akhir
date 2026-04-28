import axios from 'axios'
import { prisma } from './prisma'

const OCR_SPACE_URL = 'https://apipro2.ocr.space/parse/image'

export interface OCRResult {
  text: string
  ParsedResults?: Array<{
    ParsedText: string
    TextOverlay?: {
      Lines?: Array<{ LineText: string }>
    }
  }>
}

async function getSettings() {
  const settings = await prisma.settings.findUnique({
    where: { id: 'default' },
  })
  return settings
}

export async function processOCR(
  imageBuffer: Buffer,
  filename: string
): Promise<{ result: OCRResult; timeMs: number }> {
  const startTime = Date.now()
  
  const settings = await getSettings()
  const apiKey = settings?.ocrSpaceApiKey || process.env.OCR_SPACE_API_KEY
  
  if (!apiKey) {
    throw new Error('OCR Space API key not configured')
  }

  const formData = new FormData()
  formData.append('file', new Blob([imageBuffer as unknown as BlobPart]), filename)
  formData.append('OCREngine', '2')

  const response = await axios.post(OCR_SPACE_URL, formData, {
    headers: {
      apikey: apiKey,
    },
    timeout: 60000,
  })

  const timeMs = Date.now() - startTime

  return {
    result: response.data as OCRResult,
    timeMs,
  }
}