-- CreateTable
CREATE TABLE "KKU" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "namaKepalaKeluarga" TEXT,
    "noKK" TEXT,
    "kkDisahkanTanggal" TEXT,
    "alamat" TEXT,
    "rt" TEXT,
    "rw" TEXT,
    "kodePos" TEXT,
    "desaKelurahan" TEXT,
    "kecamatan" TEXT,
    "kabupatenKota" TEXT,
    "provinsi" TEXT,
    "waktuInput" INTEGER,
    "waktuUpload" INTEGER,
    "waktuOCR" INTEGER,
    "waktuAI" INTEGER,
    "waktuTotalAI" INTEGER,
    "modelAI" TEXT,
    "aiResult" TEXT,
    "isValidKK" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "AnggotaKeluarga" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kkId" TEXT NOT NULL,
    "namaLengkap" TEXT,
    "nik" TEXT,
    "jenisKelamin" TEXT,
    "tempatLahir" TEXT,
    "tanggalLahir" TEXT,
    "agama" TEXT,
    "pendidikan" TEXT,
    "jenisPekerjaan" TEXT,
    "golDarah" TEXT,
    "statusPerkawinan" TEXT,
    "statusHubunganDalamKeluarga" TEXT,
    "kewarganegaraan" TEXT,
    "noPaspor" TEXT,
    "noKITAP" TEXT,
    "ayah" TEXT,
    "ibu" TEXT,
    CONSTRAINT "AnggotaKeluarga_kkId_fkey" FOREIGN KEY ("kkId") REFERENCES "KKU" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
