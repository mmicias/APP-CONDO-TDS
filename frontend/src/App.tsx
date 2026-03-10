import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage, MoradorLoginPage } from './pages/Login';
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
import { Cameras } from './pages/Cameras';
import { LazerCondominio } from './pages/LazerCondominio';
import { ZeladorDashboard } from './pages/ZeladorDashboard';
import { ZeladorSolicitacoes } from './pages/ZeladorSolicitacoes';
import { AdminSolicitacoesZelador } from './pages/AdminSolicitacoesZelador';
import { AdminSolicitacoesCentral } from './pages/AdminSolicitacoesCentral';
import { ServicosAgendados } from './pages/ServicosAgendados';
import { AdminEstoque } from './pages/AdminEstoque';
import { ZeladorEstoque } from './pages/ZeladorEstoque';
import { AdminCondominio } from './pages/AdminCondominio';
import { PlatformCondominios } from './pages/PlatformCondominios';
import { AppRole, getHomeRouteForRole } from './utils/access';
import { FEATURE_CAMERA_MODULE, FEATURE_ESTOQUE_MODULE, FEATURE_MORADOR_MODULE } from './utils/features';

const PrivateRoute = ({
  children,
  roles,
  loginPath = '/operacional/login',
}: {
  children: JSX.Element;
  roles?: AppRole[];
  loginPath?: string;
}) => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (!signed) return <Navigate to={loginPath} replace />;
  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }
  return children;
};

const LoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <MoradorLoginPage />;
};

const InternalLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <LoginPage />;
};

const OperationalLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <LoginPage portalGroup="OPERATIONAL" />;
};

const AdministrativeLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <LoginPage portalGroup="ADMINISTRATIVE" />;
};

const RoleHomeRedirect = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (!signed) return <Navigate to="/operacional/login" replace />;
  return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
};

const RegisterEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (signed) return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  if (!FEATURE_MORADOR_MODULE) return <Navigate to="/" replace />;
  return <RegisterPage />;
};

const ocorrenciasRoles: AppRole[] = FEATURE_MORADOR_MODULE ? ['ADMIN', 'MORADOR', 'ZELADOR'] : ['ADMIN', 'ZELADOR'];
const ouvidoriaRoles: AppRole[] = FEATURE_MORADOR_MODULE ? ['ADMIN', 'MORADOR'] : ['ADMIN'];
const anunciosRoles: AppRole[] = FEATURE_MORADOR_MODULE ? ['ADMIN', 'MORADOR'] : ['ADMIN'];
const moradorAvisosRoles: AppRole[] = FEATURE_MORADOR_MODULE ? ['ADMIN', 'MORADOR'] : ['ADMIN'];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LoginEntry />} />
          <Route path="" element={<LoginEntry />} />
          <Route path="/login" element={<Navigate to="/operacional/login" replace />} />
          <Route path="/login/" element={<Navigate to="/operacional/login" replace />} />
          <Route path="/operacional/login" element={<OperationalLoginEntry />} />
          <Route path="/operacional/login/" element={<OperationalLoginEntry />} />
          <Route path="/administrativo/login" element={<AdministrativeLoginEntry />} />
          <Route path="/administrativo/login/" element={<AdministrativeLoginEntry />} />
          <Route path="/morador/login" element={<LoginEntry />} />
          <Route path="/morador/login/" element={<LoginEntry />} />
          <Route path="/register" element={<RegisterEntry />} />
          <Route path="/register/" element={<RegisterEntry />} />
          <Route path="/recuperar-senha" element={<RecuperarSenha />} />
          <Route path="/recuperar-senha/" element={<RecuperarSenha />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/reset-password/" element={<ResetPassword />} />

          <Route
            path="/dashboard"
            element={
              FEATURE_MORADOR_MODULE ? (
                <PrivateRoute roles={['MORADOR']} loginPath="/">
                  <Dashboard />
                </PrivateRoute>
              ) : (
                <RoleHomeRedirect />
              )
            }
          />
          <Route path="/admin/dashboard" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login"><Dashboard /></PrivateRoute>} />
          <Route path="/profissional/dashboard" element={<PrivateRoute roles={['SINDICO_PROFISSIONAL']} loginPath="/administrativo/login"><Dashboard /></PrivateRoute>} />
          <Route path="/plataforma/condominios" element={<PrivateRoute roles={['SUPER_ADMIN']} loginPath="/administrativo/login"><PlatformCondominios /></PrivateRoute>} />
          <Route path="/admin/solicitacoes" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login"><AdminSolicitacoesCentral /></PrivateRoute>} />
          <Route path="/admin/solicitacoes-zelador" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login"><AdminSolicitacoesZelador /></PrivateRoute>} />
          <Route path="/admin/condominio" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login"><AdminCondominio /></PrivateRoute>} />
          <Route
            path="/admin/estoque"
            element={
              FEATURE_ESTOQUE_MODULE ? (
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login">
                  <AdminEstoque />
                </PrivateRoute>
              ) : (
                <RoleHomeRedirect />
              )
            }
          />
          <Route path="/zelador/dashboard" element={<PrivateRoute roles={['ZELADOR']} loginPath="/operacional/login"><ZeladorDashboard /></PrivateRoute>} />
          <Route path="/zelador/solicitacoes" element={<PrivateRoute roles={['ZELADOR']} loginPath="/operacional/login"><ZeladorSolicitacoes /></PrivateRoute>} />
          <Route
            path="/zelador/estoque"
            element={
              FEATURE_ESTOQUE_MODULE ? (
                <PrivateRoute roles={['ZELADOR']} loginPath="/operacional/login">
                  <ZeladorEstoque />
                </PrivateRoute>
              ) : (
                <RoleHomeRedirect />
              )
            }
          />
          <Route path="/ocorrencias" element={<PrivateRoute roles={ocorrenciasRoles} loginPath="/"><Ocorrencias /></PrivateRoute>} />
          <Route path="/ouvidoria" element={<PrivateRoute roles={ouvidoriaRoles} loginPath="/"><Ouvidoria /></PrivateRoute>} />
          <Route path="/zeladoria" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR']}><Zeladoria /></PrivateRoute>} />
          <Route
            path="/lazer"
            element={
              <PrivateRoute roles={['ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL']}>
                <LazerCondominio />
              </PrivateRoute>
            }
          />
          <Route
            path="/cameras"
            element={
              FEATURE_CAMERA_MODULE ? (
                <PrivateRoute roles={['ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL']}>
                  <Cameras />
                </PrivateRoute>
              ) : (
                <RoleHomeRedirect />
              )
            }
          />
          <Route path="/admin/servicos-agendados" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}><ServicosAgendados /></PrivateRoute>} />
          <Route path="/anuncios" element={<PrivateRoute roles={anunciosRoles} loginPath="/"><Anuncios /></PrivateRoute>} />
          <Route path="/morador/avisos" element={<PrivateRoute roles={moradorAvisosRoles} loginPath="/"><MoradorAvisos /></PrivateRoute>} />

          <Route path="/admin/usuarios" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}><AdminUsers /></PrivateRoute>} />
          <Route path="/admin/comunicados" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}><AdminComunicados /></PrivateRoute>} />
          <Route path="/admin/anuncios" element={<PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}><AdminAnuncios /></PrivateRoute>} />

          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
