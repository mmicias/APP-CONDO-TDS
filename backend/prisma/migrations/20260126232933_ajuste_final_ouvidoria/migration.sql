/*
  Warnings:

  - You are about to drop the column `anexoUrl` on the `Ocorrencia` table. All the data in the column will be lost.
  - You are about to drop the column `fotoUrl` on the `Ocorrencia` table. All the data in the column will be lost.
  - You are about to drop the column `usuarioId` on the `Ocorrencia` table. All the data in the column will be lost.
  - The `status` column on the `Ocorrencia` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `moradorId` to the `Ocorrencia` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Ocorrencia` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Ocorrencia" DROP CONSTRAINT "Ocorrencia_usuarioId_fkey";

-- AlterTable
ALTER TABLE "Ocorrencia" DROP COLUMN "anexoUrl",
DROP COLUMN "fotoUrl",
DROP COLUMN "usuarioId",
ADD COLUMN     "fotoURL" TEXT DEFAULT '',
ADD COLUMN     "moradorId" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'ABERTO';

-- CreateTable
CREATE TABLE "Ouvidoria" (
    "id" TEXT NOT NULL,
    "assunto" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "respostaAdmin" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "moradorId" TEXT NOT NULL,

    CONSTRAINT "Ouvidoria_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Ocorrencia" ADD CONSTRAINT "Ocorrencia_moradorId_fkey" FOREIGN KEY ("moradorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ouvidoria" ADD CONSTRAINT "Ouvidoria_moradorId_fkey" FOREIGN KEY ("moradorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
