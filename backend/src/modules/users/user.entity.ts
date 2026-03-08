export enum UserRole {
  ADMIN = 'admin',
  MORADOR = 'morador',
  SUPER_ADMIN = 'super_admin',
  ZELADOR = 'zelador',
}

export class User {
  id: string;
  email: string;
  password?: string; // Opcional no retorno para segurança
  nome: string;
  apto: string;
  bloco: string;
  cpf: string; // Importante para identificação legal
  role: UserRole;
  isActive: boolean;
}
