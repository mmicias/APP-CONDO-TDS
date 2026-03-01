DO $$ BEGIN
  CREATE TYPE "StatusComunicado" AS ENUM ('ATIVO', 'FECHADO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "TipoServicoAgendado" AS ENUM (
    'MANUTENCAO',
    'LIMPEZA',
    'DETETIZACAO',
    'JARDINAGEM',
    'ABASTECIMENTO'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "StatusServicoAgendado" AS ENUM ('AGENDADO', 'FECHADO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "StatusWhatsappGrupoSolicitacao" AS ENUM ('PENDENTE', 'APROVADA', 'REJEITADA');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Comunicado"
  ADD COLUMN IF NOT EXISTS "status" "StatusComunicado" NOT NULL DEFAULT 'ATIVO',
  ADD COLUMN IF NOT EXISTS "closedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "removeAfterAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "sourceModule" TEXT,
  ADD COLUMN IF NOT EXISTS "sourceRefId" TEXT;

UPDATE "Comunicado"
SET "status" = 'ATIVO'
WHERE "status" IS NULL;

CREATE INDEX IF NOT EXISTS "Comunicado_tenantId_status_createdAt_idx"
  ON "Comunicado"("tenantId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "Comunicado_tenantId_removeAfterAt_idx"
  ON "Comunicado"("tenantId", "removeAfterAt");

CREATE TABLE IF NOT EXISTS "ServicoAgendado" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "tipo" "TipoServicoAgendado" NOT NULL,
  "descricao" TEXT,
  "areas" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "fornecedorNome" TEXT,
  "agendadoPara" TIMESTAMP(3) NOT NULL,
  "status" "StatusServicoAgendado" NOT NULL DEFAULT 'AGENDADO',
  "fechadoEm" TIMESTAMP(3),
  "observacaoFechamento" TEXT,
  "comunicadoId" TEXT NOT NULL,
  "criadoPorId" TEXT NOT NULL,
  "fechadoPorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServicoAgendado_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ServicoAgendado_comunicadoId_key"
  ON "ServicoAgendado"("comunicadoId");

CREATE INDEX IF NOT EXISTS "ServicoAgendado_tenantId_status_agendadoPara_idx"
  ON "ServicoAgendado"("tenantId", "status", "agendadoPara");

CREATE INDEX IF NOT EXISTS "ServicoAgendado_tenantId_createdAt_idx"
  ON "ServicoAgendado"("tenantId", "createdAt");

CREATE TABLE IF NOT EXISTS "WhatsappGrupoSolicitacao" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "moradorId" TEXT NOT NULL,
  "telefoneContato" TEXT NOT NULL,
  "observacaoMorador" TEXT,
  "status" "StatusWhatsappGrupoSolicitacao" NOT NULL DEFAULT 'PENDENTE',
  "observacaoAdmin" TEXT,
  "respondidoPorId" TEXT,
  "respondidoEm" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WhatsappGrupoSolicitacao_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "WhatsappGrupoSolicitacao"
    ADD CONSTRAINT "WhatsappGrupoSolicitacao_moradorId_fkey"
    FOREIGN KEY ("moradorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "WhatsappGrupoSolicitacao_tenantId_status_createdAt_idx"
  ON "WhatsappGrupoSolicitacao"("tenantId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "WhatsappGrupoSolicitacao_tenantId_moradorId_createdAt_idx"
  ON "WhatsappGrupoSolicitacao"("tenantId", "moradorId", "createdAt");
