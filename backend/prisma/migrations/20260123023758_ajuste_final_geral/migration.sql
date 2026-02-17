/*
  Warnings:

  - Added the required column `local` to the `Ocorrencia` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Ocorrencia" ADD COLUMN     "local" TEXT NOT NULL;
