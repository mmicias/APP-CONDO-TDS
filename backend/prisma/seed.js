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
  const superAdminEnabled =
    (process.env.SEED_SUPER_ADMIN_ENABLED || (nodeEnv === "production" ? "false" : "true")).trim().toLowerCase() !==
    "false";
  const superAdminTenantId = process.env.SEED_SUPER_ADMIN_TENANT_ID || "platform";
  const superAdminEmail = process.env.SEED_SUPER_ADMIN_EMAIL || "plataforma@condo.com";
  const superAdminNome = process.env.SEED_SUPER_ADMIN_NOME || "Administrador da Plataforma";
  const superAdminCpf = process.env.SEED_SUPER_ADMIN_CPF || "99999999999";
  const superAdminApto = process.env.SEED_SUPER_ADMIN_APTO || "00";
  const superAdminBloco = process.env.SEED_SUPER_ADMIN_BLOCO || "Plataforma";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD || (nodeEnv === "production" ? undefined : "admin123");
  const superAdminPassword =
    process.env.SEED_SUPER_ADMIN_PASSWORD || (nodeEnv === "production" ? undefined : "Plataforma@123");
  const profissionalEnabled =
    (process.env.SEED_PROFISSIONAL_ENABLED || (nodeEnv === "production" ? "false" : "true")).trim().toLowerCase() !==
    "false";
  const profissionalEmail = process.env.SEED_PROFISSIONAL_EMAIL || "sindica@condo.com";
  const profissionalNome = process.env.SEED_PROFISSIONAL_NOME || "Administrador";
  const profissionalCpf = process.env.SEED_PROFISSIONAL_CPF || "88888888888";
  const profissionalPassword =
    process.env.SEED_PROFISSIONAL_PASSWORD || (nodeEnv === "production" ? undefined : "Sindica@123");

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

  if (superAdminEnabled) {
    if (!superAdminPassword) {
      throw new Error("SEED_SUPER_ADMIN_PASSWORD é obrigatório quando NODE_ENV=production e SEED_SUPER_ADMIN_ENABLED=true.");
    }

    const superAdminPasswordHash = await bcrypt.hash(superAdminPassword, 10);
    const superAdmin = await prisma.user.upsert({
      where: {
        tenantId_email: {
          tenantId: superAdminTenantId,
          email: superAdminEmail,
        },
      },
      update: {
        tenantId: superAdminTenantId,
        nome: superAdminNome,
        password: superAdminPasswordHash,
        cpf: superAdminCpf,
        role: "SUPER_ADMIN",
        apto: superAdminApto,
        bloco: superAdminBloco,
      },
      create: {
        email: superAdminEmail,
        nome: superAdminNome,
        password: superAdminPasswordHash,
        cpf: superAdminCpf,
        role: "SUPER_ADMIN",
        apto: superAdminApto,
        bloco: superAdminBloco,
        tenantId: superAdminTenantId,
      },
    });

    console.log("Usuário Super Admin criado com sucesso:", superAdmin.email, "tenant:", superAdmin.tenantId);
  }

  if (profissionalEnabled) {
    if (!profissionalPassword) {
      throw new Error("SEED_PROFISSIONAL_PASSWORD é obrigatório quando NODE_ENV=production e SEED_PROFISSIONAL_ENABLED=true.");
    }

    const profissionalPasswordHash = await bcrypt.hash(profissionalPassword, 10);
    const profissional = await prisma.user.upsert({
      where: {
        tenantId_email: {
          tenantId: "platform",
          email: profissionalEmail,
        },
      },
      update: {
        tenantId: "platform",
        nome: profissionalNome,
        password: profissionalPasswordHash,
        cpf: profissionalCpf,
        role: "SINDICO_PROFISSIONAL",
        apto: "Carteira",
        bloco: "Administrador",
      },
      create: {
        email: profissionalEmail,
        nome: profissionalNome,
        password: profissionalPasswordHash,
        cpf: profissionalCpf,
        role: "SINDICO_PROFISSIONAL",
        apto: "Carteira",
        bloco: "Administrador",
        tenantId: "platform",
      },
    });

    await prisma.userCondominioAcesso.upsert({
      where: {
        userId_tenantId: {
          userId: profissional.id,
          tenantId,
        },
      },
      update: {},
      create: {
        userId: profissional.id,
        tenantId,
      },
    });

    console.log("Usuário Administrador criado com sucesso:", profissional.email, "tenant ativo base:", profissional.tenantId);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
