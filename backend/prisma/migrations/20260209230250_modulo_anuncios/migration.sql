/*
  Warnings:

  - You are about to drop the column `contato` on the `Anuncio` table. All the data in the column will be lost.
  - You are about to drop the column `moradorId` on the `Anuncio` table. All the data in the column will be lost.
  - You are about to drop the column `preco` on the `Anuncio` table. All the data in the column will be lost.
  - Added the required column `adminId` to the `Anuncio` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Anuncio" DROP CONSTRAINT "Anuncio_moradorId_fkey";

-- AlterTable
ALTER TABLE "Anuncio" DROP COLUMN "contato",
DROP COLUMN "moradorId",
DROP COLUMN "preco",
ADD COLUMN     "adminId" TEXT NOT NULL,
ADD COLUMN     "categoria" TEXT NOT NULL DEFAULT 'SERVIÇOS',
ADD COLUMN     "imagemUrl" TEXT,
ADD COLUMN     "whatsapp" TEXT,
ALTER COLUMN "status" SET DEFAULT 'ATIVO';

-- AddForeignKey
ALTER TABLE "Anuncio" ADD CONSTRAINT "Anuncio_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
