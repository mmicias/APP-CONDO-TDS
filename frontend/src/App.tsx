import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/Login';
import { RegisterPage } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Ocorrencias } from './pages/Ocorrencias';
import { AdminUsers } from './pages/AdminUsers';
import { AdminComunicados } from './pages/AdminComunicados';
import { Ouvidoria } from './pages/Ouvidoria';
import { RecuperarSenha } from './pages/RecuperarSenha';
import { ResetPassword } from './pages/ResetPassword';
import { Anuncios } from './pages/Anuncios';
import { AdminAnuncios } from './pages/AdminAnuncios';
import { Zeladoria } from './pages/Zeladoria';
import { MoradorAvisos } from './pages/MoradorAvisos';

const PrivateRoute = ({ children, role }: { children: JSX.Element, role?: string }) => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (!signed) return <Navigate to="/" />;
  if (role && user?.role !== role) return <Navigate to="/dashboard" />;
  return children;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/recuperar-senha" element={<RecuperarSenha />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/ocorrencias" element={<PrivateRoute><Ocorrencias /></PrivateRoute>} />
          <Route path="/ouvidoria" element={<PrivateRoute><Ouvidoria /></PrivateRoute>} />
          <Route path="/zeladoria" element={<PrivateRoute><Zeladoria /></PrivateRoute>} />
          <Route path="/anuncios" element={<PrivateRoute><Anuncios /></PrivateRoute>} />
          <Route path="/morador/avisos" element={<PrivateRoute><MoradorAvisos /></PrivateRoute>} />

          <Route path="/admin/usuarios" element={<PrivateRoute role="ADMIN"><AdminUsers /></PrivateRoute>} />
          <Route path="/admin/comunicados" element={<PrivateRoute role="ADMIN"><AdminComunicados /></PrivateRoute>} />
          <Route path="/admin/anuncios" element={<PrivateRoute role="ADMIN"><AdminAnuncios /></PrivateRoute>} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
