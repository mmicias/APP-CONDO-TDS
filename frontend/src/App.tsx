import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppRole, getHomeRouteForRole } from './utils/access';
import { FEATURE_CAMERA_MODULE, FEATURE_ESTOQUE_MODULE, FEATURE_MORADOR_MODULE } from './utils/features';

const MoradorLoginPage = lazy(() => import('./pages/Login').then((module) => ({ default: module.MoradorLoginPage })));
const AppOpeningPage = lazy(() => import('./pages/AppOpening').then((module) => ({ default: module.AppOpeningPage })));
const LoginPage = lazy(() => import('./pages/Login').then((module) => ({ default: module.LoginPage })));
const PlatformLoginPage = lazy(() => import('./pages/Login').then((module) => ({ default: module.PlatformLoginPage })));
const RegisterPage = lazy(() => import('./pages/Register').then((module) => ({ default: module.RegisterPage })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const Ocorrencias = lazy(() => import('./pages/Ocorrencias').then((module) => ({ default: module.Ocorrencias })));
const AdminUsers = lazy(() => import('./pages/AdminUsers').then((module) => ({ default: module.AdminUsers })));
const AdminComunicados = lazy(() => import('./pages/AdminComunicados').then((module) => ({ default: module.AdminComunicados })));
const Ouvidoria = lazy(() => import('./pages/Ouvidoria').then((module) => ({ default: module.Ouvidoria })));
const RecuperarSenha = lazy(() => import('./pages/RecuperarSenha').then((module) => ({ default: module.RecuperarSenha })));
const ResetPassword = lazy(() => import('./pages/ResetPassword').then((module) => ({ default: module.ResetPassword })));
const Anuncios = lazy(() => import('./pages/Anuncios').then((module) => ({ default: module.Anuncios })));
const AdminAnuncios = lazy(() => import('./pages/AdminAnuncios').then((module) => ({ default: module.AdminAnuncios })));
const Zeladoria = lazy(() => import('./pages/Zeladoria').then((module) => ({ default: module.Zeladoria })));
const MoradorAvisos = lazy(() => import('./pages/MoradorAvisos').then((module) => ({ default: module.MoradorAvisos })));
const Cameras = lazy(() => import('./pages/Cameras').then((module) => ({ default: module.Cameras })));
const LazerCondominio = lazy(() =>
  import('./pages/LazerCondominio').then((module) => ({ default: module.LazerCondominio })),
);
const ZeladorDashboard = lazy(() =>
  import('./pages/ZeladorDashboard').then((module) => ({ default: module.ZeladorDashboard })),
);
const ZeladorSolicitacoes = lazy(() =>
  import('./pages/ZeladorSolicitacoes').then((module) => ({ default: module.ZeladorSolicitacoes })),
);
const AdminSolicitacoesZelador = lazy(() =>
  import('./pages/AdminSolicitacoesZelador').then((module) => ({ default: module.AdminSolicitacoesZelador })),
);
const AdminSolicitacoesCentral = lazy(() =>
  import('./pages/AdminSolicitacoesCentral').then((module) => ({ default: module.AdminSolicitacoesCentral })),
);
const ServicosAgendados = lazy(() =>
  import('./pages/ServicosAgendados').then((module) => ({ default: module.ServicosAgendados })),
);
const AdminEstoque = lazy(() => import('./pages/AdminEstoque').then((module) => ({ default: module.AdminEstoque })));
const ZeladorEstoque = lazy(() =>
  import('./pages/ZeladorEstoque').then((module) => ({ default: module.ZeladorEstoque })),
);
const AdminCondominio = lazy(() =>
  import('./pages/AdminCondominio').then((module) => ({ default: module.AdminCondominio })),
);
const AdminTelefonesUteis = lazy(() =>
  import('./pages/AdminTelefonesUteis').then((module) => ({ default: module.AdminTelefonesUteis })),
);
const PlatformCondominios = lazy(() =>
  import('./pages/PlatformCondominios').then((module) => ({ default: module.PlatformCondominios })),
);

const AppRouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-slate-100">
    <div className="rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3 text-sm font-medium">
      Carregando módulo...
    </div>
  </div>
);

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
  if (loading) return <AppRouteFallback />;
  if (!signed) return <Navigate to={loginPath} replace />;
  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }
  return children;
};

const LoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <MoradorLoginPage />;
};

const AppOpeningEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <AppOpeningPage />;
};

const InternalLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <LoginPage />;
};

const OperationalLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <LoginPage portalGroup="OPERATIONAL" />;
};

const AdministrativeLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <LoginPage portalGroup="ADMINISTRATIVE" />;
};

const PlatformLoginEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (signed) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }
  return <PlatformLoginPage />;
};

const RoleHomeRedirect = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
  if (!signed) return <Navigate to="/operacional/login" replace />;
  return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
};

const RegisterEntry = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return <AppRouteFallback />;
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
        <Suspense fallback={<AppRouteFallback />}>
          <Routes>
            <Route path="/" element={<AppOpeningEntry />} />
            <Route path="" element={<AppOpeningEntry />} />
            <Route path="/login" element={<Navigate to="/morador/login" replace />} />
            <Route path="/login/" element={<Navigate to="/morador/login" replace />} />
            <Route path="/operacional/login" element={<OperationalLoginEntry />} />
            <Route path="/operacional/login/" element={<OperationalLoginEntry />} />
            <Route path="/administrativo/login" element={<AdministrativeLoginEntry />} />
            <Route path="/administrativo/login/" element={<AdministrativeLoginEntry />} />
            <Route path="/plataforma/login" element={<PlatformLoginEntry />} />
            <Route path="/plataforma/login/" element={<PlatformLoginEntry />} />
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
            <Route
              path="/admin/dashboard"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login">
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/profissional/dashboard"
              element={
                <PrivateRoute roles={['SINDICO_PROFISSIONAL']} loginPath="/administrativo/login">
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/plataforma/condominios"
              element={
                <PrivateRoute roles={['SUPER_ADMIN']} loginPath="/plataforma/login">
                  <PlatformCondominios />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/solicitacoes"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login">
                  <AdminSolicitacoesCentral />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/solicitacoes-zelador"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login">
                  <AdminSolicitacoesZelador />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/condominio"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login">
                  <AdminCondominio />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/telefones-uteis"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']} loginPath="/operacional/login">
                  <AdminTelefonesUteis />
                </PrivateRoute>
              }
            />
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
            <Route
              path="/zelador/dashboard"
              element={
                <PrivateRoute roles={['ZELADOR']} loginPath="/operacional/login">
                  <ZeladorDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/zelador/solicitacoes"
              element={
                <PrivateRoute roles={['ZELADOR']} loginPath="/operacional/login">
                  <ZeladorSolicitacoes />
                </PrivateRoute>
              }
            />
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
            <Route
              path="/ocorrencias"
              element={
                <PrivateRoute roles={ocorrenciasRoles} loginPath="/">
                  <Ocorrencias />
                </PrivateRoute>
              }
            />
            <Route
              path="/ouvidoria"
              element={
                <PrivateRoute roles={ouvidoriaRoles} loginPath="/">
                  <Ouvidoria />
                </PrivateRoute>
              }
            />
            <Route
              path="/zeladoria"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR']}>
                  <Zeladoria />
                </PrivateRoute>
              }
            />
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
            <Route
              path="/admin/servicos-agendados"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}>
                  <ServicosAgendados />
                </PrivateRoute>
              }
            />
            <Route
              path="/anuncios"
              element={
                <PrivateRoute roles={anunciosRoles} loginPath="/">
                  <Anuncios />
                </PrivateRoute>
              }
            />
            <Route
              path="/morador/avisos"
              element={
                <PrivateRoute roles={moradorAvisosRoles} loginPath="/">
                  <MoradorAvisos />
                </PrivateRoute>
              }
            />

            <Route
              path="/admin/usuarios"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}>
                  <AdminUsers />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/comunicados"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}>
                  <AdminComunicados />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/anuncios"
              element={
                <PrivateRoute roles={['ADMIN', 'SINDICO_PROFISSIONAL']}>
                  <AdminAnuncios />
                </PrivateRoute>
              }
            />

            <Route path="*" element={<RoleHomeRedirect />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
