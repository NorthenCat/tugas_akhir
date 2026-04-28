-- AlterTable
ALTER TABLE "KKU" ADD COLUMN "cerAI" REAL;
ALTER TABLE "KKU" ADD COLUMN "cerOCR" REAL;
ALTER TABLE "KKU" ADD COLUMN "ocrText" TEXT;
ALTER TABLE "KKU" ADD COLUMN "werAI" REAL;
ALTER TABLE "KKU" ADD COLUMN "werOCR" REAL;

-- CreateTable
CREATE TABLE "Settings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "openaiApiKey" TEXT,
    "ocrSpaceApiKey" TEXT,
    "systemPrompt" TEXT,
    "userPromptTemplate" TEXT,
    "defaultModel" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
