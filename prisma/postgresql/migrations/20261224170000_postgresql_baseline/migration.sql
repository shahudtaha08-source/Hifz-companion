-- CreateTable
CREATE TABLE "QuranDataset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checksum" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "QuranDataset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Surah" (
    "id" INTEGER NOT NULL,
    "nameArabic" TEXT NOT NULL,
    "nameTransliterated" TEXT NOT NULL,
    "nameTranslated" TEXT,
    "revelationType" TEXT NOT NULL,
    "totalAyahs" INTEGER NOT NULL,
    "datasetId" TEXT NOT NULL,

    CONSTRAINT "Surah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ayah" (
    "id" TEXT NOT NULL,
    "surahId" INTEGER NOT NULL,
    "numberInSurah" INTEGER NOT NULL,
    "globalAyahNumber" INTEGER NOT NULL,
    "textUthmani" TEXT NOT NULL,
    "textSearchNormalized" TEXT NOT NULL,
    "juz" INTEGER NOT NULL,
    "hizb" INTEGER NOT NULL,
    "rubAlHizb" INTEGER,
    "page" INTEGER,
    "isSajdah" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ayah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MutashabihatMatch" (
    "id" TEXT NOT NULL,
    "sourceAyahId" TEXT NOT NULL,
    "targetAyahId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "similarity" DOUBLE PRECISION NOT NULL,
    "method" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "sourcePhraseStart" INTEGER NOT NULL,
    "sourcePhraseEnd" INTEGER NOT NULL,
    "targetPhraseStart" INTEGER NOT NULL,
    "targetPhraseEnd" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MutashabihatMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranslationSource" (
    "id" TEXT NOT NULL,
    "languageCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TranslationSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AyahTranslation" (
    "id" TEXT NOT NULL,
    "ayahId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "languageCode" TEXT NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "AyahTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "authUserId" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AyahStatus" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ayahId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AyahStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "RevisionSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionEntry" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ayahId" TEXT NOT NULL,
    "revisedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recallQuality" TEXT NOT NULL,
    "mistakeCount" INTEGER NOT NULL DEFAULT 0,
    "confidence" INTEGER NOT NULL DEFAULT 3,
    "recalledWithoutLooking" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RevisionEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mistake" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ayahId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mistake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ayahId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MutashabihatCollection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MutashabihatCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MutashabihatCollectionItem" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "ayahAId" TEXT NOT NULL,
    "ayahBId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MutashabihatCollectionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionStreak" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastActiveDay" TIMESTAMP(3),

    CONSTRAINT "RevisionStreak_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Surah_datasetId_idx" ON "Surah"("datasetId");

-- CreateIndex
CREATE UNIQUE INDEX "Ayah_globalAyahNumber_key" ON "Ayah"("globalAyahNumber");

-- CreateIndex
CREATE INDEX "Ayah_juz_idx" ON "Ayah"("juz");

-- CreateIndex
CREATE INDEX "Ayah_page_idx" ON "Ayah"("page");

-- CreateIndex
CREATE UNIQUE INDEX "Ayah_surahId_numberInSurah_key" ON "Ayah"("surahId", "numberInSurah");

-- CreateIndex
CREATE INDEX "MutashabihatMatch_sourceAyahId_similarity_idx" ON "MutashabihatMatch"("sourceAyahId", "similarity");

-- CreateIndex
CREATE UNIQUE INDEX "MutashabihatMatch_sourceAyahId_targetAyahId_key" ON "MutashabihatMatch"("sourceAyahId", "targetAyahId");

-- CreateIndex
CREATE INDEX "AyahTranslation_ayahId_idx" ON "AyahTranslation"("ayahId");

-- CreateIndex
CREATE UNIQUE INDEX "AyahTranslation_ayahId_sourceId_key" ON "AyahTranslation"("ayahId", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_authUserId_key" ON "User"("authUserId");

-- CreateIndex
CREATE INDEX "AyahStatus_userId_status_idx" ON "AyahStatus"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AyahStatus_userId_ayahId_key" ON "AyahStatus"("userId", "ayahId");

-- CreateIndex
CREATE INDEX "RevisionEntry_userId_ayahId_revisedAt_idx" ON "RevisionEntry"("userId", "ayahId", "revisedAt");

-- CreateIndex
CREATE INDEX "Mistake_userId_ayahId_idx" ON "Mistake"("userId", "ayahId");

-- CreateIndex
CREATE INDEX "Mistake_userId_type_idx" ON "Mistake"("userId", "type");

-- CreateIndex
CREATE INDEX "Note_userId_ayahId_idx" ON "Note"("userId", "ayahId");

-- CreateIndex
CREATE UNIQUE INDEX "RevisionStreak_userId_key" ON "RevisionStreak"("userId");

-- AddForeignKey
ALTER TABLE "Surah" ADD CONSTRAINT "Surah_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "QuranDataset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ayah" ADD CONSTRAINT "Ayah_surahId_fkey" FOREIGN KEY ("surahId") REFERENCES "Surah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutashabihatMatch" ADD CONSTRAINT "MutashabihatMatch_sourceAyahId_fkey" FOREIGN KEY ("sourceAyahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutashabihatMatch" ADD CONSTRAINT "MutashabihatMatch_targetAyahId_fkey" FOREIGN KEY ("targetAyahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AyahTranslation" ADD CONSTRAINT "AyahTranslation_ayahId_fkey" FOREIGN KEY ("ayahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AyahTranslation" ADD CONSTRAINT "AyahTranslation_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "TranslationSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AyahStatus" ADD CONSTRAINT "AyahStatus_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AyahStatus" ADD CONSTRAINT "AyahStatus_ayahId_fkey" FOREIGN KEY ("ayahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionSession" ADD CONSTRAINT "RevisionSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEntry" ADD CONSTRAINT "RevisionEntry_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "RevisionSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEntry" ADD CONSTRAINT "RevisionEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEntry" ADD CONSTRAINT "RevisionEntry_ayahId_fkey" FOREIGN KEY ("ayahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mistake" ADD CONSTRAINT "Mistake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mistake" ADD CONSTRAINT "Mistake_ayahId_fkey" FOREIGN KEY ("ayahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_ayahId_fkey" FOREIGN KEY ("ayahId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutashabihatCollection" ADD CONSTRAINT "MutashabihatCollection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutashabihatCollectionItem" ADD CONSTRAINT "MutashabihatCollectionItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "MutashabihatCollection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutashabihatCollectionItem" ADD CONSTRAINT "MutashabihatCollectionItem_ayahAId_fkey" FOREIGN KEY ("ayahAId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutashabihatCollectionItem" ADD CONSTRAINT "MutashabihatCollectionItem_ayahBId_fkey" FOREIGN KEY ("ayahBId") REFERENCES "Ayah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionStreak" ADD CONSTRAINT "RevisionStreak_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

