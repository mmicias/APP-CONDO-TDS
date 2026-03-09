CREATE TYPE "CameraGrupoAcesso" AS ENUM ('PRINCIPAL', 'SECUNDARIA');
CREATE TYPE "CameraStatus" AS ENUM ('ATIVA', 'INATIVA', 'MANUTENCAO');
CREATE TYPE "CameraIntegracaoTipo" AS ENUM ('INTELBRAS', 'RTSP_CUSTOM');
CREATE TYPE "CameraStreamProtocolo" AS ENUM ('HLS', 'WEBRTC', 'RTSP');

CREATE TABLE "CameraCondominio" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "cameraIdExterno" TEXT,
  "nome" TEXT NOT NULL,
  "descricao" TEXT,
  "grupoAcesso" "CameraGrupoAcesso" NOT NULL DEFAULT 'PRINCIPAL',
  "status" "CameraStatus" NOT NULL DEFAULT 'ATIVA',
  "integracaoTipo" "CameraIntegracaoTipo" NOT NULL DEFAULT 'INTELBRAS',
  "streamProtocolo" "CameraStreamProtocolo" NOT NULL DEFAULT 'HLS',
  "dvrNome" TEXT,
  "canalDvr" INTEGER,
  "localInstalacao" TEXT,
  "rtspHost" TEXT,
  "rtspPort" INTEGER,
  "rtspPath" TEXT,
  "rtspUrl" TEXT,
  "usuarioAcesso" TEXT,
  "senhaAcesso" TEXT,
  "possuiInfravermelho" BOOLEAN NOT NULL DEFAULT true,
  "exibirTimestamp" BOOLEAN NOT NULL DEFAULT true,
  "permiteMorador" BOOLEAN NOT NULL DEFAULT false,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CameraCondominio_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CameraAcessoEvento" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL DEFAULT 'tenant-default',
  "cameraId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "tipoAcesso" TEXT NOT NULL,
  "origem" TEXT,
  "ip" TEXT,
  "userAgent" TEXT,
  "sucesso" BOOLEAN NOT NULL DEFAULT true,
  "detalhe" TEXT,
  "tokenExpiraEm" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CameraAcessoEvento_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CameraCondominio_tenantId_nome_key"
  ON "CameraCondominio"("tenantId", "nome");

CREATE UNIQUE INDEX "CameraCondominio_tenantId_cameraIdExterno_key"
  ON "CameraCondominio"("tenantId", "cameraIdExterno");

CREATE INDEX "CameraCondominio_tenantId_grupoAcesso_ativo_idx"
  ON "CameraCondominio"("tenantId", "grupoAcesso", "ativo");

CREATE INDEX "CameraCondominio_tenantId_status_updatedAt_idx"
  ON "CameraCondominio"("tenantId", "status", "updatedAt");

CREATE INDEX "CameraAcessoEvento_tenantId_cameraId_createdAt_idx"
  ON "CameraAcessoEvento"("tenantId", "cameraId", "createdAt");

CREATE INDEX "CameraAcessoEvento_tenantId_userId_createdAt_idx"
  ON "CameraAcessoEvento"("tenantId", "userId", "createdAt");

CREATE INDEX "CameraAcessoEvento_tenantId_role_createdAt_idx"
  ON "CameraAcessoEvento"("tenantId", "role", "createdAt");

ALTER TABLE "CameraAcessoEvento"
  ADD CONSTRAINT "CameraAcessoEvento_cameraId_fkey"
  FOREIGN KEY ("cameraId") REFERENCES "CameraCondominio"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CameraAcessoEvento"
  ADD CONSTRAINT "CameraAcessoEvento_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
