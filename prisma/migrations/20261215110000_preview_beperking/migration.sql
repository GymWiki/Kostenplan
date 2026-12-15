-- Voorbeeld-rekentools (gratis account) en vragen aan de hovenier.
ALTER TABLE "Tool" ADD COLUMN "previewVerlooptOp" TIMESTAMP(3);
ALTER TABLE "ImportJob" ADD COLUMN "goedgekeurd" JSONB;

CREATE TABLE "ImportVraag" (
    "id" TEXT NOT NULL,
    "importJobId" TEXT NOT NULL,
    "vraag" TEXT NOT NULL,
    "antwoord" TEXT,
    "gesteldDoor" TEXT NOT NULL,
    "gesteldOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "beantwoordOp" TIMESTAMP(3),
    CONSTRAINT "ImportVraag_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ImportVraag_importJobId_idx" ON "ImportVraag"("importJobId");
ALTER TABLE "ImportVraag" ADD CONSTRAINT "ImportVraag_importJobId_fkey" FOREIGN KEY ("importJobId") REFERENCES "ImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImportVraag" ENABLE ROW LEVEL SECURITY;

-- Een voorbeeld is beperkt zolang het bedrijf geen Pro heeft (override gaat voor): dan kan er niets aan de rekentool veranderen, ook niet via een
-- directe aanroep van de app. Oplevering door ons team zet binnen een transactie kostenplan.preview_schrijven = 'on'.
CREATE OR REPLACE FUNCTION kp_preview_beperkt(tool_id text) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM "Tool" t JOIN "Company" c ON c.id = t."companyId"
    WHERE t.id = tool_id AND t."previewVerlooptOp" IS NOT NULL AND COALESCE(c."overrideTier", c."subscriptionTier") <> 'PRO'
  ) AND COALESCE(current_setting('kostenplan.preview_schrijven', true), '') <> 'on';
$$;

CREATE OR REPLACE FUNCTION kp_blokkeer_preview() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  rij jsonb;
  tid text;
BEGIN
  IF TG_OP = 'DELETE' THEN rij := to_jsonb(OLD); ELSE rij := to_jsonb(NEW); END IF;
  IF TG_TABLE_NAME IN ('Product', 'CostSettings', 'Branding') THEN
    tid := rij->>'toolId';
  ELSIF TG_TABLE_NAME IN ('MaterialCategory', 'ExtraOption') THEN
    SELECT "toolId" INTO tid FROM "Product" WHERE id = rij->>'productId';
  ELSIF TG_TABLE_NAME = 'MaterialOption' THEN
    SELECT p."toolId" INTO tid FROM "MaterialCategory" mc JOIN "Product" p ON p.id = mc."productId" WHERE mc.id = rij->>'materialCategoryId';
  END IF;
  IF tid IS NOT NULL AND kp_preview_beperkt(tid) THEN
    RAISE EXCEPTION 'Deze rekentool is een voorbeeld en kan niet worden gewijzigd.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION kp_blokkeer_preview_tool() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF kp_preview_beperkt(OLD.id) THEN
    IF NEW.status = 'GEPUBLICEERD' THEN
      RAISE EXCEPTION 'Een voorbeeld kan niet live worden gezet.';
    END IF;
    IF (NEW."companyId", NEW.naam, NEW.slug, NEW.status, NEW.icoon, NEW."order", NEW.werkgebied::text, NEW."resultaatConfig"::text, NEW."leadFormConfig"::text, NEW."embedConfig"::text, NEW."weergaveConfig"::text, NEW."activeCalculatorConfigId", NEW."previewVerlooptOp")
       IS DISTINCT FROM
       (OLD."companyId", OLD.naam, OLD.slug, OLD.status, OLD.icoon, OLD."order", OLD.werkgebied::text, OLD."resultaatConfig"::text, OLD."leadFormConfig"::text, OLD."embedConfig"::text, OLD."weergaveConfig"::text, OLD."activeCalculatorConfigId", OLD."previewVerlooptOp") THEN
      RAISE EXCEPTION 'Deze rekentool is een voorbeeld en kan niet worden gewijzigd.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER kp_preview_product BEFORE INSERT OR UPDATE OR DELETE ON "Product" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview();
CREATE TRIGGER kp_preview_categorie BEFORE INSERT OR UPDATE OR DELETE ON "MaterialCategory" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview();
CREATE TRIGGER kp_preview_optie BEFORE INSERT OR UPDATE OR DELETE ON "MaterialOption" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview();
CREATE TRIGGER kp_preview_extra BEFORE INSERT OR UPDATE OR DELETE ON "ExtraOption" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview();
CREATE TRIGGER kp_preview_kosten BEFORE INSERT OR UPDATE OR DELETE ON "CostSettings" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview();
CREATE TRIGGER kp_preview_branding BEFORE INSERT OR UPDATE OR DELETE ON "Branding" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview();
CREATE TRIGGER kp_preview_tool BEFORE UPDATE ON "Tool" FOR EACH ROW EXECUTE FUNCTION kp_blokkeer_preview_tool();
