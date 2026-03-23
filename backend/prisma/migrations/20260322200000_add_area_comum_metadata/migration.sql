DO $$ BEGIN
    CREATE TYPE "TipoAreaComumLazer" AS ENUM ('RESERVAVEL', 'PISCINA', 'SERVICO', 'OUTRA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "AreaComumLazer"
ADD COLUMN IF NOT EXISTS "tipo" "TipoAreaComumLazer" NOT NULL DEFAULT 'RESERVAVEL';

ALTER TABLE "AreaComumLazer"
ADD COLUMN IF NOT EXISTS "localizacao" TEXT;

ALTER TABLE "AreaComumLazer"
ADD COLUMN IF NOT EXISTS "horarioFuncionamento" TEXT;

ALTER TABLE "AreaComumLazer"
ADD COLUMN IF NOT EXISTS "orientacoesUso" TEXT;

ALTER TABLE "AreaComumLazer"
ADD COLUMN IF NOT EXISTS "capacidadeMaxima" INTEGER;

ALTER TABLE "AreaComumLazer"
ADD COLUMN IF NOT EXISTS "permiteReserva" BOOLEAN NOT NULL DEFAULT true;

UPDATE "AreaComumLazer"
SET "tipo" = CASE
    WHEN lower(coalesce("slug", '')) LIKE '%piscina%'
      OR lower(coalesce("nome", '')) LIKE '%piscina%'
    THEN 'PISCINA'::"TipoAreaComumLazer"
    ELSE 'RESERVAVEL'::"TipoAreaComumLazer"
END;

UPDATE "AreaComumLazer"
SET "permiteReserva" = CASE
    WHEN "tipo" = 'PISCINA' THEN false
    ELSE true
END;

CREATE INDEX IF NOT EXISTS "AreaComumLazer_tenantId_tipo_ativo_ordemExibicao_idx"
ON "AreaComumLazer"("tenantId", "tipo", "ativo", "ordemExibicao");
