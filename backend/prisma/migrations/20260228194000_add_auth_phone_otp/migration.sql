-- Login por telefone (OTP): fundacao de dados
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phoneE164" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phoneVerifiedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "User_tenantId_phoneE164_key"
  ON "User"("tenantId", "phoneE164");

DO $$ BEGIN
  CREATE TYPE "AuthOtpChannel" AS ENUM ('SMS', 'WHATSAPP');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "AuthOtpChallenge" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT,
  "portal" "Role" NOT NULL,
  "phoneE164" TEXT NOT NULL,
  "channel" "AuthOtpChannel" NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  "resendCount" INTEGER NOT NULL DEFAULT 0,
  "nextResendAt" TIMESTAMP(3),
  "requestIp" TEXT,
  "requestUa" TEXT,
  "providerMessageId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuthOtpChallenge_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "AuthOtpChallenge"
    ADD CONSTRAINT "AuthOtpChallenge_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "AuthOtpChallenge_tenantId_phoneE164_createdAt_idx"
  ON "AuthOtpChallenge"("tenantId", "phoneE164", "createdAt");

CREATE INDEX IF NOT EXISTS "AuthOtpChallenge_expiresAt_idx"
  ON "AuthOtpChallenge"("expiresAt");

CREATE INDEX IF NOT EXISTS "AuthOtpChallenge_consumedAt_idx"
  ON "AuthOtpChallenge"("consumedAt");
