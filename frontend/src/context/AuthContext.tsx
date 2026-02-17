import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';


interface User {
  id: string;
  nome: string;
  role: 'ADMIN' | 'MORADOR';
  apto?: string; 
}

interface AuthContextData {
  signed: boolean;
  user: User | null;
  login(email: string, pass: string): Promise<void>;
  logout(): void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Ao carregar o app, verifica se já existe um token e um utilizador guardados
    const storagedUser = localStorage.getItem('@CondoApp:user');
    const storagedToken = localStorage.getItem('@CondoApp:token');

    if (storagedUser && storagedToken) {
      setUser(JSON.parse(storagedUser));
      api.defaults.headers.Authorization = `Bearer ${storagedToken}`;
    }
    setLoading(false);
  }, []);

async function login(email: string, password: string) {
  try {
    const response = await api.post('/auth/login', { email, password });
    
    // Desestrutura o token e os dados do utilizador
    const { access_token, user: userData } = response.data;

    if (!userData) {
      throw new Error("Dados do utilizador não encontrados na resposta");
    }

    // AJUSTE AQUI: O 403 ocorre porque o backend/token/storage divergem.
    // Vamos garantir que o userData salvo seja exatamente o que o app espera.
    const userToSave = {
      ...userData,
      role: userData.role.toUpperCase() // Força 'ADMIN' ou 'MORADOR' em maiúsculas
    };

    // Guardar no Storage
    localStorage.setItem('@CondoApp:token', access_token);
    localStorage.setItem('@CondoApp:user', JSON.stringify(userToSave));

    // Configurar o header para as próximas chamadas
    api.defaults.headers.Authorization = `Bearer ${access_token}`;
    
    setUser(userToSave);
    
  } catch (error) {
    console.error("Erro no login:", error);
    throw error;
  }
}

  function logout() {
    // Limpa os dados do navegador ao sair
    localStorage.removeItem('@CondoApp:token');
    localStorage.removeItem('@CondoApp:user');
    setUser(null);
    window.location.href = '/';
  }

  return (
    <AuthContext.Provider value={{ signed: !!user, user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook personalizado para facilitar o uso nos componentes
export const useAuth = () => useContext(AuthContext);