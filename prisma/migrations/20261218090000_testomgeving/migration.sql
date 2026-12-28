-- Testomgeving voor het support-dashboard, feature flags en de lijst met verzonden testmails.
ALTER TABLE "Company" ADD COLUMN "isTest" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Company" ADD COLUMN "testSleutel" TEXT;
CREATE UNIQUE INDEX "Company_testSleutel_key" ON "Company"("testSleutel");

CREATE TYPE "FeatureFlagBereik" AS ENUM ('UIT', 'TEST', 'ADMIN', 'IEDEREEN');

CREATE TABLE "FeatureFlag" (
    "sleutel" TEXT NOT NULL,
    "omschrijving" TEXT NOT NULL,
    "bereik" "FeatureFlagBereik" NOT NULL DEFAULT 'TEST',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("sleutel")
);

CREATE TABLE "TestMail" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bron" TEXT NOT NULL,
    "aan" TEXT NOT NULL,
    "onderwerp" TEXT NOT NULL,
    "tekst" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TestMail_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TestMail_createdAt_idx" ON "TestMail"("createdAt");

-- Alleen de server (Prisma) leest en schrijft deze tabellen; geen toegang via de publieke Supabase-API.
ALTER TABLE "FeatureFlag" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TestMail" ENABLE ROW LEVEL SECURITY;

-- Voorbeeldvlag: staat alleen aan voor het testaccount.
INSERT INTO "FeatureFlag" ("sleutel", "omschrijving", "bereik", "updatedAt")
VALUES ('voorbeeld-nieuwe-functie', 'Voorbeeldvlag: laat zien hoe een nieuwe functie eerst alleen in de testomgeving verschijnt.', 'TEST', CURRENT_TIMESTAMP);
