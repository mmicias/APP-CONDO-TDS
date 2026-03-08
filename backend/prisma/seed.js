"use strict";
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const nodeEnv = process.env.NODE_ENV || "development";
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@condo.com";
  const adminNome = process.env.SEED_ADMIN_NOME || "Administrador Geral";
  const adminCpf = process.env.SEED_ADMIN_CPF || "000.000.000-00";
  const adminApto = process.env.SEED_ADMIN_APTO || "00";
  const adminBloco = process.env.SEED_ADMIN_BLOCO || "Adm";
  const tenantId = process.env.SEED_TENANT_ID || process.env.TENANT_DEFAULT_ID || "tenant-default";
  const tenantSlug = process.env.SEED_TENANT_SLUG || "terra-do-sol";
  const tenantNome = process.env.SEED_TENANT_NOME || "Condomínio Terra do Sol";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD || (nodeEnv === "production" ? undefined : "admin123");

  if (!adminPassword) {
    throw new Error("SEED_ADMIN_PASSWORD é obrigatório quando NODE_ENV=production.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.condominio.upsert({
    where: { id: tenantId },
    update: {
      slug: tenantSlug,
      nome: tenantNome,
      ativo: true,
    },
    create: {
      id: tenantId,
      slug: tenantSlug,
      nome: tenantNome,
      ativo: true,
    },
  });

  const admin = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId,
        email: adminEmail,
      },
    },
    update: {
      tenantId,
      nome: adminNome,
      password: passwordHash,
      cpf: adminCpf,
      role: "ADMIN",
      apto: adminApto,
      bloco: adminBloco,
    },
    create: {
      email: adminEmail,
      nome: adminNome,
      password: passwordHash,
      cpf: adminCpf,
      role: "ADMIN",
      apto: adminApto,
      bloco: adminBloco,
      tenantId,
    },
  });

  console.log("Usuário Admin criado/atualizado com sucesso:", admin.email, "tenant:", admin.tenantId);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
