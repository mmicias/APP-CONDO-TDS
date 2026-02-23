-- CreateTable
CREATE TABLE "ZeladoriaTarefa" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "local" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "funcionarioId" TEXT,
    "observacaoFinal" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ZeladoriaTarefa_pkey" PRIMARY KEY ("id")
);
