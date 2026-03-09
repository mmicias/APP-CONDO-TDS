CREATE TABLE IF NOT EXISTS "ZeladoriaRotina" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "diaSemana" INTEGER NOT NULL,
  "categoria" TEXT NOT NULL,
  "titulo" TEXT NOT NULL,
  "descricao" TEXT,
  "ativa" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ZeladoriaRotina_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ZeladoriaRotina_tenantId_diaSemana_categoria_titulo_key"
  ON "ZeladoriaRotina"("tenantId", "diaSemana", "categoria", "titulo");

CREATE INDEX IF NOT EXISTS "ZeladoriaRotina_tenantId_ativa_diaSemana_idx"
  ON "ZeladoriaRotina"("tenantId", "ativa", "diaSemana");

ALTER TABLE "ZeladoriaChecklistItem"
  ADD COLUMN IF NOT EXISTS "rotinaId" TEXT;

CREATE INDEX IF NOT EXISTS "ZeladoriaChecklistItem_tenantId_rotinaId_weekStartAt_idx"
  ON "ZeladoriaChecklistItem"("tenantId", "rotinaId", "weekStartAt");
