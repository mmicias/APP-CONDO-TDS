DO $$ BEGIN
  CREATE TYPE "TipoMovimentoEstoque" AS ENUM ('ENTRADA', 'SAIDA', 'AJUSTE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "StatusSolicitacaoEstoque" AS ENUM ('PENDENTE', 'APROVADA', 'REJEITADA', 'CONCLUIDA');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PrioridadeSolicitacaoEstoque" AS ENUM ('BAIXA', 'MEDIA', 'ALTA');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "EstoqueItem" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "nome" TEXT NOT NULL,
  "descricao" TEXT,
  "categoria" TEXT,
  "unidade" TEXT NOT NULL DEFAULT 'UN',
  "saldoAtual" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "estoqueMinimo" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EstoqueItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "EstoqueMovimento" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "itemId" TEXT NOT NULL,
  "tipo" "TipoMovimentoEstoque" NOT NULL,
  "quantidade" DECIMAL(12,2) NOT NULL,
  "saldoAnterior" DECIMAL(12,2) NOT NULL,
  "saldoPosterior" DECIMAL(12,2) NOT NULL,
  "motivo" TEXT,
  "origem" TEXT,
  "origemRefId" TEXT,
  "actorId" TEXT NOT NULL,
  "actorNome" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EstoqueMovimento_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "EstoqueSolicitacao" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "itemId" TEXT NOT NULL,
  "quantidadeSolicitada" DECIMAL(12,2) NOT NULL,
  "prioridade" "PrioridadeSolicitacaoEstoque" NOT NULL DEFAULT 'MEDIA',
  "justificativa" TEXT,
  "status" "StatusSolicitacaoEstoque" NOT NULL DEFAULT 'PENDENTE',
  "respostaAdmin" TEXT,
  "solicitadoPorId" TEXT NOT NULL,
  "solicitadoPorNome" TEXT,
  "respondidoPorId" TEXT,
  "respondidoPorNome" TEXT,
  "respondidoEm" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EstoqueSolicitacao_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "EstoqueItem_tenantId_nome_key"
  ON "EstoqueItem"("tenantId", "nome");

CREATE INDEX IF NOT EXISTS "EstoqueItem_tenantId_ativo_updatedAt_idx"
  ON "EstoqueItem"("tenantId", "ativo", "updatedAt");

CREATE INDEX IF NOT EXISTS "EstoqueMovimento_tenantId_itemId_createdAt_idx"
  ON "EstoqueMovimento"("tenantId", "itemId", "createdAt");

CREATE INDEX IF NOT EXISTS "EstoqueMovimento_tenantId_tipo_createdAt_idx"
  ON "EstoqueMovimento"("tenantId", "tipo", "createdAt");

CREATE INDEX IF NOT EXISTS "EstoqueSolicitacao_tenantId_status_createdAt_idx"
  ON "EstoqueSolicitacao"("tenantId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "EstoqueSolicitacao_tenantId_solicitadoPorId_createdAt_idx"
  ON "EstoqueSolicitacao"("tenantId", "solicitadoPorId", "createdAt");

CREATE INDEX IF NOT EXISTS "EstoqueSolicitacao_tenantId_itemId_createdAt_idx"
  ON "EstoqueSolicitacao"("tenantId", "itemId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "EstoqueMovimento"
    ADD CONSTRAINT "EstoqueMovimento_itemId_fkey"
      FOREIGN KEY ("itemId") REFERENCES "EstoqueItem"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "EstoqueMovimento"
    ADD CONSTRAINT "EstoqueMovimento_actorId_fkey"
      FOREIGN KEY ("actorId") REFERENCES "User"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "EstoqueSolicitacao"
    ADD CONSTRAINT "EstoqueSolicitacao_itemId_fkey"
      FOREIGN KEY ("itemId") REFERENCES "EstoqueItem"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "EstoqueSolicitacao"
    ADD CONSTRAINT "EstoqueSolicitacao_solicitadoPorId_fkey"
      FOREIGN KEY ("solicitadoPorId") REFERENCES "User"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "EstoqueSolicitacao"
    ADD CONSTRAINT "EstoqueSolicitacao_respondidoPorId_fkey"
      FOREIGN KEY ("respondidoPorId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
