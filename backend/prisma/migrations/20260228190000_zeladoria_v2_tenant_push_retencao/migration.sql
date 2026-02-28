-- Tenant obrigatório em todas as entidades funcionais
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "Area" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "Transparencia" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "Comunicado" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "Ocorrencia" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "Ouvidoria" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "Anuncio" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "ZeladoriaTarefa" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "MoradorAviso" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "MoradorAvisoFoto" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';
ALTER TABLE "TelefoneUtil" ADD COLUMN IF NOT EXISTS "tenantId" TEXT NOT NULL DEFAULT 'tenant-default';

-- Propaga tenant para dados existentes ligados a usuário
UPDATE "Ocorrencia" o
SET "tenantId" = u."tenantId"
FROM "User" u
WHERE o."moradorId" = u."id";

UPDATE "Ouvidoria" o
SET "tenantId" = u."tenantId"
FROM "User" u
WHERE o."moradorId" = u."id";

UPDATE "Anuncio" a
SET "tenantId" = u."tenantId"
FROM "User" u
WHERE a."adminId" = u."id";

UPDATE "MoradorAviso" a
SET "tenantId" = u."tenantId"
FROM "User" u
WHERE a."moradorId" = u."id";

UPDATE "MoradorAvisoFoto" f
SET "tenantId" = a."tenantId"
FROM "MoradorAviso" a
WHERE f."avisoId" = a."id";

-- Zeladoria V2: status completo + avaliação
ALTER TABLE "ZeladoriaTarefa" ADD COLUMN IF NOT EXISTS "avaliacaoNota" TEXT;
ALTER TABLE "ZeladoriaTarefa" ADD COLUMN IF NOT EXISTS "avaliacaoComentario" TEXT;
ALTER TABLE "ZeladoriaTarefa" ADD COLUMN IF NOT EXISTS "avaliadoAt" TIMESTAMP(3);
ALTER TABLE "ZeladoriaTarefa" ALTER COLUMN "status" SET DEFAULT 'CRIADA';

UPDATE "ZeladoriaTarefa"
SET "status" = CASE
  WHEN "status" = 'PENDENTE' THEN 'CRIADA'
  WHEN "status" = 'EM_ANDAMENTO' THEN 'TRABALHANDO'
  ELSE "status"
END;

-- Persistência de push/notificações
CREATE TABLE IF NOT EXISTS "NotificacaoPush" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "userId" TEXT NOT NULL,
  "modulo" TEXT NOT NULL,
  "evento" TEXT NOT NULL,
  "titulo" TEXT NOT NULL,
  "mensagem" TEXT NOT NULL,
  "payload" JSONB,
  "lidaAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NotificacaoPush_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "NotificacaoPush"
    ADD CONSTRAINT "NotificacaoPush_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "User_tenantId_role_idx" ON "User"("tenantId", "role");
CREATE INDEX IF NOT EXISTS "Area_tenantId_createdAt_idx" ON "Area"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "Transparencia_tenantId_createdAt_idx" ON "Transparencia"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "Comunicado_tenantId_createdAt_idx" ON "Comunicado"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "Ocorrencia_tenantId_createdAt_idx" ON "Ocorrencia"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "Ouvidoria_tenantId_createdAt_idx" ON "Ouvidoria"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "Anuncio_tenantId_createdAt_idx" ON "Anuncio"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "ZeladoriaTarefa_tenantId_status_createdAt_idx" ON "ZeladoriaTarefa"("tenantId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "MoradorAviso_tenantId_status_createdAt_idx" ON "MoradorAviso"("tenantId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "MoradorAvisoFoto_tenantId_createdAt_idx" ON "MoradorAvisoFoto"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "TelefoneUtil_tenantId_createdAt_idx" ON "TelefoneUtil"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "NotificacaoPush_tenantId_createdAt_idx" ON "NotificacaoPush"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "NotificacaoPush_tenantId_userId_lidaAt_createdAt_idx" ON "NotificacaoPush"("tenantId", "userId", "lidaAt", "createdAt");
