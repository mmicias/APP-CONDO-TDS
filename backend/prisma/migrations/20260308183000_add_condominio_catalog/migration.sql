CREATE TABLE IF NOT EXISTS "Condominio" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "nome" TEXT NOT NULL,
  "dominio" TEXT,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Condominio_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Condominio_slug_key" ON "Condominio"("slug");
CREATE INDEX IF NOT EXISTS "Condominio_ativo_nome_idx" ON "Condominio"("ativo", "nome");

INSERT INTO "Condominio" ("id", "slug", "nome", "dominio", "ativo")
VALUES ('tenant-default', 'terra-do-sol', 'Condomínio Terra do Sol', NULL, true)
ON CONFLICT ("id") DO UPDATE
SET
  "slug" = EXCLUDED."slug",
  "nome" = EXCLUDED."nome",
  "ativo" = EXCLUDED."ativo",
  "updatedAt" = CURRENT_TIMESTAMP;
