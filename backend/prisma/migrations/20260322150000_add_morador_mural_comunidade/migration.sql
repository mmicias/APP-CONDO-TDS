-- CreateEnum
CREATE TYPE "TipoMoradorMural" AS ENUM ('ACHADOS_PERDIDOS', 'DOACAO', 'COMUNIDADE', 'OUTROS');

-- CreateEnum
CREATE TYPE "StatusMoradorMural" AS ENUM ('ATIVO', 'ENCERRADO');

-- CreateTable
CREATE TABLE "MoradorMuralPost" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" "TipoMoradorMural" NOT NULL DEFAULT 'ACHADOS_PERDIDOS',
    "status" "StatusMoradorMural" NOT NULL DEFAULT 'ATIVO',
    "localReferencia" TEXT,
    "contato" TEXT,
    "imagemUrl" TEXT,
    "moradorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MoradorMuralPost_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MoradorMuralPost_tenantId_status_createdAt_idx" ON "MoradorMuralPost"("tenantId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "MoradorMuralPost_tenantId_categoria_createdAt_idx" ON "MoradorMuralPost"("tenantId", "categoria", "createdAt");

-- AddForeignKey
ALTER TABLE "MoradorMuralPost" ADD CONSTRAINT "MoradorMuralPost_moradorId_fkey" FOREIGN KEY ("moradorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
