CREATE TABLE IF NOT EXISTS "ZeladoriaChecklistItem" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "weekStartAt" TIMESTAMP(3) NOT NULL,
  "diaSemana" INTEGER NOT NULL,
  "categoria" TEXT NOT NULL,
  "titulo" TEXT NOT NULL,
  "descricao" TEXT,
  "concluida" BOOLEAN NOT NULL DEFAULT false,
  "concluidaAt" TIMESTAMP(3),
  "concluidaPorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ZeladoriaChecklistItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ZeladoriaChecklistItem_tenantId_weekStartAt_diaSemana_categoria_tit_key"
  ON "ZeladoriaChecklistItem"("tenantId", "weekStartAt", "diaSemana", "categoria", "titulo");

CREATE INDEX IF NOT EXISTS "ZeladoriaChecklistItem_tenantId_weekStartAt_diaSemana_idx"
  ON "ZeladoriaChecklistItem"("tenantId", "weekStartAt", "diaSemana");

CREATE INDEX IF NOT EXISTS "ZeladoriaChecklistItem_tenantId_concluida_updatedAt_idx"
  ON "ZeladoriaChecklistItem"("tenantId", "concluida", "updatedAt");
