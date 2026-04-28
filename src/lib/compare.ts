export interface ComparisonResult {
  cer: number
  wer: number
  fieldMatch: number
  completeness: number
  fieldDetails: FieldComparison[]
  anggotaComparison: AnggotaComparison[]
  anggotaMatch: number
}

export interface AnggotaComparison {
  index: number
  nama: string
  nik: MatchResult
  tempatLahir: MatchResult
  tanggalLahir: MatchResult
  jenisKelamin: MatchResult
  agama: MatchResult
  pendidikan: MatchResult
  pekerjaan: MatchResult
  golDarah: MatchResult
  statusPerkawinan: MatchResult
  statusHubungan: MatchResult
  kewarganegaraan: MatchResult
  matchPercentage: number
}

export interface MatchResult {
  manual: string | null
  ai: string | null
  match: boolean
  percentage: number
}

export interface FieldComparison {
  field: string
  manualValue: string | null
  aiValue: string | null
  match: boolean
  matchPercentage: number
}

/**
 * Levenshtein edit distance (insert/delete/substitute = 1)
 */
function editDistance(a: string[], b: string[]): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }
  return dp[m][n]
}

export function compareStrings(
  manual: string | null | undefined,
  ai: string | null | undefined
): { cer: number; wer: number; match: boolean; matchPercentage: number } {
  const manualStr = (manual || '').toString().trim().toLowerCase()
  const aiStr = (ai || '').toString().trim().toLowerCase()

  if (!manualStr && !aiStr) {
    return { cer: 0, wer: 0, match: true, matchPercentage: 100 }
  }

  if (!manualStr || !aiStr) {
    return {
      cer: 100,
      wer: 100,
      match: false,
      matchPercentage: 0,
    }
  }

  // CER pakai Levenshtein-based formula: edit_distance / max(N_ref, 1)
  // Reference = manual (ground truth)
  const charDist = editDistance(manualStr.split(''), aiStr.split(''))
  const cer = (charDist / Math.max(manualStr.length, 1)) * 100

  const manualWords = manualStr.split(/\s+/).filter(Boolean)
  const aiWords = aiStr.split(/\s+/).filter(Boolean)
  const wordDist = editDistance(manualWords, aiWords)
  const wer = (wordDist / Math.max(manualWords.length, 1)) * 100

  const match = manualStr === aiStr
  const matchPercentage = match ? 100 : Math.max(0, 100 - cer)

  return { cer, wer, match, matchPercentage }
}

/**
 * Compare raw OCR text against manual input (concatenated as reference).
 * Used to measure OCR quality independent of AI extraction.
 */
export function compareOCRtoManual(
  ocrText: string | null | undefined,
  manual: Record<string, unknown>
): { cer: number; wer: number; manualReference: string; ocrText: string } {
  const ocr = (ocrText || '').toString().trim()
  const ref = buildManualReference(manual)

  if (!ref) {
    return { cer: 0, wer: 0, manualReference: '', ocrText: ocr }
  }

  const { cer, wer } = compareStrings(ref, ocr)
  return { cer, wer, manualReference: ref, ocrText: ocr }
}

/**
 * Concatenate every meaningful manual field into a single reference string.
 * Used as ground truth for OCR CER/WER computation.
 */
function buildManualReference(manual: Record<string, unknown>): string {
  const parts: string[] = []
  const fields = [
    'noKK',
    'namaKepalaKeluarga',
    'alamat',
    'rt',
    'rw',
    'kodePos',
    'desaKelurahan',
    'kecamatan',
    'kabupatenKota',
    'provinsi',
  ]
  for (const f of fields) {
    const v = manual[f]
    if (v && typeof v === 'string' && v.trim()) parts.push(v.trim())
  }

  const anggota = (manual.anggotaKeluarga as Array<Record<string, unknown>>) || []
  for (const a of anggota) {
    const aFields = [
      'namaLengkap',
      'nik',
      'jenisKelamin',
      'tempatLahir',
      'tanggalLahir',
      'agama',
      'pendidikan',
      'jenisPekerjaan',
      'statusPerkawinan',
      'statusHubunganDalamKeluarga',
      'kewarganegaraan',
      'ayah',
      'ibu',
    ]
    for (const f of aFields) {
      const v = a[f]
      if (v && typeof v === 'string' && v.trim()) parts.push(v.trim())
    }
  }
  return parts.join(' ')
}

export function compareKKData(
  manual: Record<string, unknown>,
  ai: Record<string, unknown>
): ComparisonResult {
  const fieldsToCompare = [
    'namaKepalaKeluarga',
    'noKK',
    'alamat',
    'rt',
    'rw',
    'kodePos',
    'desaKelurahan',
    'kecamatan',
    'kabupatenKota',
    'provinsi',
    'kkDisahkanTanggal',
  ]

  const fieldDetails: FieldComparison[] = []
  let totalMatchPercentage = 0
  let validFields = 0

  for (const field of fieldsToCompare) {
    const manualValue = (manual[field] as string) || null
    const aiValue = (ai[field] as string) || null

    const { match, matchPercentage } = compareStrings(manualValue, aiValue)

    fieldDetails.push({
      field,
      manualValue,
      aiValue,
      match,
      matchPercentage,
    })

    totalMatchPercentage += matchPercentage
    if (manualValue || aiValue) {
      validFields++
    }
  }

  const fieldMatch = validFields > 0 ? totalMatchPercentage / validFields : 0

  const anggotaComparison = compareAnggotaKeluarga(manual, ai)
  const anggotaMatch = calculateAnggotaMatch(anggotaComparison)

  const completeness = calculateCompleteness(manual, ai)

  const overallCER = calculateOverallCER(manual, ai)
  const overallWER = calculateOverallWER(manual, ai)

  return {
    cer: overallCER,
    wer: overallWER,
    fieldMatch,
    completeness,
    fieldDetails,
    anggotaComparison,
    anggotaMatch,
  }
}

function compareAnggotaKeluarga(
  manual: Record<string, unknown>,
  ai: Record<string, unknown>
): AnggotaComparison[] {
  const manualAnggota = (manual.anggotaKeluarga as Array<Record<string, unknown>>) || []
  const aiAnggota = (ai.AnggotaKeluarga as Array<Record<string, unknown>>) || []

  const comparisons: AnggotaComparison[] = []
  const maxLen = Math.max(manualAnggota.length, aiAnggota.length)

  for (let i = 0; i < maxLen; i++) {
    const m = manualAnggota[i]
    const a = aiAnggota[i]

    if (!m && !a) continue

    const fields: Array<{ key: string; manualField: string; aiField: string }> = [
      { key: 'nik', manualField: 'nik', aiField: 'NIK' },
      { key: 'tempatLahir', manualField: 'tempatLahir', aiField: 'TempatLahir' },
      { key: 'tanggalLahir', manualField: 'tanggalLahir', aiField: 'TanggalLahir' },
      { key: 'jenisKelamin', manualField: 'jenisKelamin', aiField: 'JenisKelamin' },
      { key: 'agama', manualField: 'agama', aiField: 'Agama' },
      { key: 'pendidikan', manualField: 'pendidikan', aiField: 'Pendidikan' },
      { key: 'pekerjaan', manualField: 'jenisPekerjaan', aiField: 'JenisPekerjaan' },
      { key: 'golDarah', manualField: 'golDarah', aiField: 'GolonganDarah' },
      { key: 'statusPerkawinan', manualField: 'statusPerkawinan', aiField: 'StatusPerkawinan' },
      { key: 'statusHubungan', manualField: 'statusHubunganDalamKeluarga', aiField: 'StatusHubunganDalamKeluarga' },
      { key: 'kewarganegaraan', manualField: 'kewarganegaraan', aiField: 'Kewarganegaraan' },
    ]

    let totalPercentage = 0
    let validFields = 0
    const results: Record<string, MatchResult> = {}

    for (const f of fields) {
      const manualVal = m ? (m[f.manualField] as string) || null : null
      const aiVal = a ? (a[f.aiField] as string) || null : null
      const { match, matchPercentage } = compareStrings(manualVal, aiVal)
      results[f.key] = { manual: manualVal, ai: aiVal, match, percentage: matchPercentage }

      totalPercentage += matchPercentage
      if (manualVal || aiVal) validFields++
    }

    comparisons.push({
      index: i + 1,
      nama: (m?.namaLengkap as string) || (a?.NamaLengkap as string) || `Anggota ${i + 1}`,
      nik: results.nik,
      tempatLahir: results.tempatLahir,
      tanggalLahir: results.tanggalLahir,
      jenisKelamin: results.jenisKelamin,
      agama: results.agama,
      pendidikan: results.pendidikan,
      pekerjaan: results.pekerjaan,
      golDarah: results.golDarah,
      statusPerkawinan: results.statusPerkawinan,
      statusHubungan: results.statusHubungan,
      kewarganegaraan: results.kewarganegaraan,
      matchPercentage: validFields > 0 ? totalPercentage / validFields : 0,
    })
  }

  return comparisons
}

function calculateAnggotaMatch(anggotaComparison: AnggotaComparison[]): number {
  if (anggotaComparison.length === 0) return 0
  const total = anggotaComparison.reduce((sum, a) => sum + a.matchPercentage, 0)
  return total / anggotaComparison.length
}

function calculateCompleteness(
  manual: Record<string, unknown>,
  ai: Record<string, unknown>
): number {
  const importantFields = [
    'namaKepalaKeluarga',
    'noKK',
    'alamat',
    'rt',
    'rw',
    'desaKelurahan',
    'kecamatan',
    'kabupatenKota',
    'provinsi',
  ]

  let filledCount = 0
  for (const field of importantFields) {
    const aiValue = ai[field]
    if (aiValue && typeof aiValue === 'string' && aiValue.trim() !== '') {
      filledCount++
    }
  }

  return (filledCount / importantFields.length) * 100
}

function calculateOverallCER(
  manual: Record<string, unknown>,
  ai: Record<string, unknown>
): number {
  const fields = ['namaKepalaKeluarga', 'alamat', 'desaKelurahan', 'kecamatan', 'kabupatenKota', 'provinsi']

  let totalCER = 0
  let count = 0

  for (const field of fields) {
    const manualValue = (manual[field] as string) || null
    const aiValue = (ai[field] as string) || null

    const { cer } = compareStrings(manualValue, aiValue)
    totalCER += cer
    if (manualValue || aiValue) {
      count++
    }
  }

  return count > 0 ? totalCER / count : 0
}

function calculateOverallWER(
  manual: Record<string, unknown>,
  ai: Record<string, unknown>
): number {
  const fields = ['namaKepalaKeluarga', 'alamat', 'desaKelurahan', 'kecamatan', 'kabupatenKota', 'provinsi']

  let totalWER = 0
  let count = 0

  for (const field of fields) {
    const manualValue = (manual[field] as string) || null
    const aiValue = (ai[field] as string) || null

    const { wer } = compareStrings(manualValue, aiValue)
    totalWER += wer
    if (manualValue || aiValue) {
      count++
    }
  }

  return count > 0 ? totalWER / count : 0
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

export function formatTimeMs(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const millis = ms % 1000
  return `${seconds}.${(millis / 100).toFixed(0)}`
}