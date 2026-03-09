DO $$ BEGIN
    CREATE TYPE "TipoEspacoLazer" AS ENUM ('CHURRASQUEIRA', 'SALAO_FESTAS');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "StatusPiscina" AS ENUM ('LIVRE', 'MANUTENCAO', 'LIMPEZA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "StatusReservaEspacoLazer" AS ENUM ('AGENDADA', 'CANCELADA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "LazerStatusPiscina" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
    "status" "StatusPiscina" NOT NULL DEFAULT 'LIVRE',
    "observacao" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LazerStatusPiscina_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ReservaEspacoLazer" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
    "moradorId" TEXT NOT NULL,
    "tipoEspaco" "TipoEspacoLazer" NOT NULL,
    "titulo" TEXT,
    "observacao" TEXT,
    "inicioAt" TIMESTAMP(3) NOT NULL,
    "fimAt" TIMESTAMP(3) NOT NULL,
    "status" "StatusReservaEspacoLazer" NOT NULL DEFAULT 'AGENDADA',
    "lembrete72hEnviadoAt" TIMESTAMP(3),
    "lembrete24hEnviadoAt" TIMESTAMP(3),
    "canceladoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReservaEspacoLazer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "LazerStatusPiscina_tenantId_key" ON "LazerStatusPiscina"("tenantId");
CREATE INDEX IF NOT EXISTS "LazerStatusPiscina_tenantId_status_idx" ON "LazerStatusPiscina"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "ReservaEspacoLazer_tenantId_tipoEspaco_status_inicioAt_fimAt_idx" ON "ReservaEspacoLazer"("tenantId", "tipoEspaco", "status", "inicioAt", "fimAt");
CREATE INDEX IF NOT EXISTS "ReservaEspacoLazer_tenantId_moradorId_createdAt_idx" ON "ReservaEspacoLazer"("tenantId", "moradorId", "createdAt");

DO $$ BEGIN
    ALTER TABLE "LazerStatusPiscina" ADD CONSTRAINT "LazerStatusPiscina_updatedById_fkey"
    FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "ReservaEspacoLazer" ADD CONSTRAINT "ReservaEspacoLazer_moradorId_fkey"
    FOREIGN KEY ("moradorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
