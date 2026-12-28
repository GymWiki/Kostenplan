-- Zachte onboarding: voortgang per gebruiker en het moment van de eerste keer live (funnel).
ALTER TABLE "Company" ADD COLUMN "eersteLiveOp" TIMESTAMP(3);

CREATE TABLE "OnboardingVoortgang" (
    "userId" TEXT NOT NULL,
    "bestaand" BOOLEAN NOT NULL DEFAULT false,
    "rondleiding" TEXT,
    "checklistGesloten" BOOLEAN NOT NULL DEFAULT false,
    "checklistIngeklapt" BOOLEAN NOT NULL DEFAULT false,
    "uitgeprobeerdOp" TIMESTAMP(3),
    "gesloten" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OnboardingVoortgang_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "OnboardingVoortgang" ADD CONSTRAINT "OnboardingVoortgang_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OnboardingVoortgang" ENABLE ROW LEVEL SECURITY;

-- Alle bestaande gebruikers gelden als onboarded: zij zien de rondleiding niet (wel optioneel te starten).
INSERT INTO "OnboardingVoortgang" ("userId", "bestaand", "rondleiding", "checklistGesloten", "updatedAt")
SELECT "id", true, 'overgeslagen', true, CURRENT_TIMESTAMP FROM "User"
ON CONFLICT ("userId") DO NOTHING;

-- Bedrijven die al live staan hebben hun eerste-live-moment niet vastgelegd; laat ze buiten de funnel (de funnel telt alleen nieuwe gebruikers).
