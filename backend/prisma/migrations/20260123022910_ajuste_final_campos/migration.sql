/*
  Warnings:

  - You are about to drop the column `moradorId` on the `Ocorrencia` table. All the data in the column will be lost.
  - Added the required column `usuarioId` to the `Ocorrencia` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Ocorrencia" DROP CONSTRAINT "Ocorrencia_moradorId_fkey";

-- AlterTable
ALTER TABLE "Ocorrencia" DROP COLUMN "moradorId",
ADD COLUMN     "anexoUrl" TEXT,
ADD COLUMN     "usuarioId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "Ocorrencia" ADD CONSTRAINT "Ocorrencia_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
