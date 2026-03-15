CREATE TABLE IF NOT EXISTS "AreaComumLazer" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordemExibicao" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AreaComumLazer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AreaComumLazer_tenantId_slug_key" ON "AreaComumLazer"("tenantId", "slug");
CREATE UNIQUE INDEX IF NOT EXISTS "AreaComumLazer_tenantId_nome_key" ON "AreaComumLazer"("tenantId", "nome");
CREATE INDEX IF NOT EXISTS "AreaComumLazer_tenantId_ativo_ordemExibicao_nome_idx" ON "AreaComumLazer"("tenantId", "ativo", "ordemExibicao", "nome");

WITH tenant_ids AS (
    SELECT "id" AS "tenantId" FROM "Condominio"
    UNION
    SELECT DISTINCT "tenantId" FROM "User"
    UNION
    SELECT DISTINCT "tenantId" FROM "ReservaEspacoLazer"
    UNION
    SELECT DISTINCT "tenantId" FROM "LazerStatusPiscina"
)
INSERT INTO "AreaComumLazer" ("id", "tenantId", "slug", "nome", "ativo", "ordemExibicao", "createdAt", "updatedAt")
SELECT CONCAT("tenantId", ':churrasqueira'), "tenantId", 'churrasqueira', 'Churrasqueira', true, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM tenant_ids
WHERE "tenantId" IS NOT NULL
AND NOT EXISTS (
    SELECT 1
    FROM "AreaComumLazer" area
    WHERE area."tenantId" = tenant_ids."tenantId"
      AND area."slug" = 'churrasqueira'
);

WITH tenant_ids AS (
    SELECT "id" AS "tenantId" FROM "Condominio"
    UNION
    SELECT DISTINCT "tenantId" FROM "User"
    UNION
    SELECT DISTINCT "tenantId" FROM "ReservaEspacoLazer"
    UNION
    SELECT DISTINCT "tenantId" FROM "LazerStatusPiscina"
)
INSERT INTO "AreaComumLazer" ("id", "tenantId", "slug", "nome", "ativo", "ordemExibicao", "createdAt", "updatedAt")
SELECT CONCAT("tenantId", ':salao-festas'), "tenantId", 'salao-festas', 'Salão de festas', true, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM tenant_ids
WHERE "tenantId" IS NOT NULL
AND NOT EXISTS (
    SELECT 1
    FROM "AreaComumLazer" area
    WHERE area."tenantId" = tenant_ids."tenantId"
      AND area."slug" = 'salao-festas'
);

ALTER TABLE "ReservaEspacoLazer"
ADD COLUMN IF NOT EXISTS "areaComumId" TEXT;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'ReservaEspacoLazer'
          AND column_name = 'tipoEspaco'
    ) THEN
        UPDATE "ReservaEspacoLazer" reserva
        SET "areaComumId" = area."id"
        FROM "AreaComumLazer" area
        WHERE area."tenantId" = reserva."tenantId"
          AND area."slug" = CASE reserva."tipoEspaco"
            WHEN 'CHURRASQUEIRA' THEN 'churrasqueira'
            WHEN 'SALAO_FESTAS' THEN 'salao-festas'
            ELSE area."slug"
          END
          AND reserva."areaComumId" IS NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "ReservaEspacoLazer"
        WHERE "areaComumId" IS NULL
    ) THEN
        RAISE EXCEPTION 'Falha ao migrar reservas de lazer para areas comuns dinamicas.';
    END IF;
END $$;

ALTER TABLE "ReservaEspacoLazer"
ALTER COLUMN "areaComumId" SET NOT NULL;

CREATE INDEX IF NOT EXISTS "ReservaEspacoLazer_tenantId_areaComumId_status_inicioAt_fimAt_idx" ON "ReservaEspacoLazer"("tenantId", "areaComumId", "status", "inicioAt", "fimAt");

DO $$ BEGIN
    ALTER TABLE "ReservaEspacoLazer" ADD CONSTRAINT "ReservaEspacoLazer_areaComumId_fkey"
    FOREIGN KEY ("areaComumId") REFERENCES "AreaComumLazer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DROP INDEX IF EXISTS "ReservaEspacoLazer_tenantId_tipoEspaco_status_inicioAt_fimAt_idx";

ALTER TABLE "ReservaEspacoLazer"
DROP COLUMN IF EXISTS "tipoEspaco";

DROP TYPE IF EXISTS "TipoEspacoLazer";
