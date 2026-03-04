ALTER TABLE "Ocorrencia"
  ADD COLUMN IF NOT EXISTS "observacaoAtendimento" TEXT,
  ADD COLUMN IF NOT EXISTS "atendidoPorId" TEXT,
  ADD COLUMN IF NOT EXISTS "atendidoPorNome" TEXT,
  ADD COLUMN IF NOT EXISTS "atendidoEm" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Ocorrencia_tenantId_status_createdAt_idx"
  ON "Ocorrencia"("tenantId", "status", "createdAt");
