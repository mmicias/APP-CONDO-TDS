"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcrypt");
const prisma = new client_1.PrismaClient();
async function main() {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.upsert({
        where: { email: 'admin@condo.com' },
        update: {},
        create: {
            email: 'admin@condo.com',
            nome: 'Administrador Teste',
            password: hashedPassword,
            apto: '00',
            bloco: 'A',
            cpf: '12345678900',
            role: 'ADMIN',
        },
    });
}
main()
    .catch((e) => console.error(e))
    .finally(async () => await prisma.$disconnect());
