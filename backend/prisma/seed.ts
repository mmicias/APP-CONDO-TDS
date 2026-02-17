import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@condo.com' },
    update: {},
    create: {
      email: 'admin@condo.com',
      nome: 'Administrador Geral',
      password: passwordHash, // Nome conforme o erro na imagem
      cpf: '000.000.000-00',   // CAMPO OBRIGATÓRIO
      role: 'ADMIN',
      apto: '00',
      bloco: 'Adm'
    },
  });

  console.log('Usuário Admin criado com sucesso:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });