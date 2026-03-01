CREATE TABLE "TelefoneUtil" (
    "id" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "profissao" TEXT NOT NULL,
    "contato" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TelefoneUtil_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TelefoneUtil_categoria_idx" ON "TelefoneUtil"("categoria");
