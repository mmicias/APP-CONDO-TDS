export declare enum UserRole {
    ADMIN = "admin",
    MORADOR = "morador"
}
export declare class User {
    id: string;
    email: string;
    password?: string;
    nome: string;
    apto: string;
    bloco: string;
    cpf: string;
    role: UserRole;
    isActive: boolean;
}
