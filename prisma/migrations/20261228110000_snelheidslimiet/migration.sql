CREATE TABLE "SnelheidsLimiet" (
    "id" TEXT NOT NULL,
    "sleutel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SnelheidsLimiet_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SnelheidsLimiet_sleutel_createdAt_idx" ON "SnelheidsLimiet"("sleutel", "createdAt");
CREATE INDEX "SnelheidsLimiet_createdAt_idx" ON "SnelheidsLimiet"("createdAt");
ALTER TABLE "SnelheidsLimiet" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN REVOKE ALL ON "SnelheidsLimiet" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN REVOKE ALL ON "SnelheidsLimiet" FROM authenticated; END IF;
END $$;
