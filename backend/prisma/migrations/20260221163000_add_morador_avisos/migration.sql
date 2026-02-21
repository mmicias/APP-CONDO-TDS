-- CreateEnum
CREATE TYPE "TipoMoradorAviso" AS ENUM ('OBRA', 'VAZAMENTO', 'INFORME', 'OUTROS');

-- CreateEnum
CREATE TYPE "StatusMoradorAviso" AS ENUM ('INICIADO', 'EM_ANDAMENTO', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "TipoFotoAviso" AS ENUM ('ANTES', 'DEPOIS');

-- CreateTable
CREATE TABLE "MoradorAviso" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "detalhes" TEXT,
    "tipo" "TipoMoradorAviso" NOT NULL DEFAULT 'INFORME',
    "status" "StatusMoradorAviso" NOT NULL DEFAULT 'INICIADO',
    "moradorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MoradorAviso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoradorAvisoFoto" (
    "id" TEXT NOT NULL,
    "avisoId" TEXT NOT NULL,
    "tipo" "TipoFotoAviso" NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoradorAvisoFoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MoradorAviso_moradorId_createdAt_idx" ON "MoradorAviso"("moradorId", "createdAt");

-- CreateIndex
CREATE INDEX "MoradorAviso_status_tipo_createdAt_idx" ON "MoradorAviso"("status", "tipo", "createdAt");

-- AddForeignKey
ALTER TABLE "MoradorAviso" ADD CONSTRAINT "MoradorAviso_moradorId_fkey" FOREIGN KEY ("moradorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoradorAvisoFoto" ADD CONSTRAINT "MoradorAvisoFoto_avisoId_fkey" FOREIGN KEY ("avisoId") REFERENCES "MoradorAviso"("id") ON DELETE CASCADE ON UPDATE CASCADE;
