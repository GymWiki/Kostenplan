-- Support-dashboard: interne tabellen. RLS aan zonder policies, net als de andere tabellen (alleen de app, als tabel-owner, komt erbij).
CREATE TYPE "ImportStatus" AS ENUM ('ONTVANGEN', 'CONCEPT', 'IN_REVIEW', 'KLAAR', 'LIVE', 'WACHTLIJST');

CREATE TABLE "ImportJob" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "toolId" TEXT,
    "status" "ImportStatus" NOT NULL DEFAULT 'ONTVANGEN',
    "klaarOp" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReviewSessie" (
    "id" TEXT NOT NULL,
    "importJobId" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "startOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "eindOp" TIMESTAMP(3),
    CONSTRAINT "ReviewSessie_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "companyId" TEXT,
    "model" TEXT NOT NULL,
    "actie" TEXT NOT NULL,
    "recordId" TEXT,
    "oud" JSONB,
    "nieuw" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminSessie" (
    "tokenHash" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verlooptOp" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdminSessie_pkey" PRIMARY KEY ("tokenHash")
);

CREATE TABLE "AdminInstelling" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "maxGratisConceptenPerWeek" INTEGER NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdminInstelling_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ImportJob_companyId_idx" ON "ImportJob"("companyId");
CREATE INDEX "ImportJob_status_createdAt_idx" ON "ImportJob"("status", "createdAt");
CREATE INDEX "ReviewSessie_importJobId_idx" ON "ReviewSessie"("importJobId");
CREATE INDEX "AdminAuditLog_companyId_createdAt_idx" ON "AdminAuditLog"("companyId", "createdAt");
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");
CREATE INDEX "AdminSessie_adminUserId_idx" ON "AdminSessie"("adminUserId");

ALTER TABLE "ImportJob" ADD CONSTRAINT "ImportJob_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReviewSessie" ADD CONSTRAINT "ReviewSessie_importJobId_fkey" FOREIGN KEY ("importJobId") REFERENCES "ImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ImportJob" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ReviewSessie" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminAuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminSessie" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminInstelling" ENABLE ROW LEVEL SECURITY;
