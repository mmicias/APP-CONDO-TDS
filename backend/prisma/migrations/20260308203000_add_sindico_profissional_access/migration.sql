ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SINDICO_PROFISSIONAL';

CREATE TABLE IF NOT EXISTS "UserCondominioAcesso" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserCondominioAcesso_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserCondominioAcesso_userId_tenantId_key"
  ON "UserCondominioAcesso"("userId", "tenantId");

CREATE INDEX IF NOT EXISTS "UserCondominioAcesso_tenantId_userId_idx"
  ON "UserCondominioAcesso"("tenantId", "userId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'UserCondominioAcesso_userId_fkey'
      AND table_name = 'UserCondominioAcesso'
  ) THEN
    ALTER TABLE "UserCondominioAcesso"
      ADD CONSTRAINT "UserCondominioAcesso_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
