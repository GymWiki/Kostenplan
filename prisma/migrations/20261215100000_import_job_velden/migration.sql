-- Inrichtingsaanvraag: bestand, vragenlijst, filter en verwerkingsresultaat (alleen beheer; de tabel heeft RLS aan zonder policies).
ALTER TABLE "ImportJob" ADD COLUMN "bestandPad" TEXT;
ALTER TABLE "ImportJob" ADD COLUMN "bestandNaam" TEXT;
ALTER TABLE "ImportJob" ADD COLUMN "bestandGrootte" INTEGER;
ALTER TABLE "ImportJob" ADD COLUMN "bestandType" TEXT;
ALTER TABLE "ImportJob" ADD COLUMN "vragenlijst" JSONB;
ALTER TABLE "ImportJob" ADD COLUMN "kvkNummer" TEXT;
ALTER TABLE "ImportJob" ADD COLUMN "websiteUrl" TEXT;
ALTER TABLE "ImportJob" ADD COLUMN "fouten" JSONB;
ALTER TABLE "ImportJob" ADD COLUMN "parseSamenvatting" JSONB;
ALTER TABLE "ImportJob" ADD COLUMN "aiMetadata" JSONB;
ALTER TABLE "ImportJob" ADD COLUMN "conceptDraft" JSONB;
ALTER TABLE "ImportJob" ADD COLUMN "verwerkingStartOp" TIMESTAMP(3);
ALTER TABLE "ImportJob" ADD COLUMN "verwerktOp" TIMESTAMP(3);
