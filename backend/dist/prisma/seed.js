"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcrypt");
const prisma = new client_1.PrismaClient();
async function main() {
    const passwordHash = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@condo.com' },
        update: {},
        create: {
            email: 'admin@condo.com',
            nome: 'Administrador Geral',
            password: passwordHash,
            cpf: '000.000.000-00',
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
//# sourceMappingURL=seed.js.map