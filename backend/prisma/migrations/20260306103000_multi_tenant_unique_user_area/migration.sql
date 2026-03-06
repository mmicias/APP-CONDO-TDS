DROP INDEX IF EXISTS "User_email_key";
DROP INDEX IF EXISTS "User_cpf_key";
DROP INDEX IF EXISTS "Area_nome_key";

CREATE UNIQUE INDEX IF NOT EXISTS "User_tenantId_email_key"
  ON "User"("tenantId", "email");

CREATE UNIQUE INDEX IF NOT EXISTS "User_tenantId_cpf_key"
  ON "User"("tenantId", "cpf");

CREATE UNIQUE INDEX IF NOT EXISTS "Area_tenantId_nome_key"
  ON "Area"("tenantId", "nome");
