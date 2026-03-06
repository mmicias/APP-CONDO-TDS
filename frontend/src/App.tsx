import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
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
import { ZeladorDashboard } from './pages/ZeladorDashboard';
import { ZeladorSolicitacoes } from './pages/ZeladorSolicitacoes';
import { AdminSolicitacoesZelador } from './pages/AdminSolicitacoesZelador';
import { ServicosAgendados } from './pages/ServicosAgendados';
import { AppRole, getHomeRouteForRole } from './utils/access';
import { FEATURE_MORADOR_MODULE, FEATURE_THEME_TOGGLE } from './utils/features';
import { ThemeToggle } from './components/ThemeToggle';

const PrivateRoute = ({ children, roles }: { children: JSX.Element; roles?: AppRole[] }) => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (!signed) return <Navigate to="/" />;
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
  return <LoginPage />;
};

const RoleHomeRedirect = () => {
  const { signed, user, loading } = useAuth();
  if (loading) return null;
  if (!signed) return <Navigate to="/" replace />;
  return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
};

const FloatingLogout = () => {
  const { signed, loading, logout } = useAuth();
  const location = useLocation();

  if (loading || !signed) return null;

  const hiddenPaths = ['/', '/register', '/recuperar-senha', '/reset-password', '/dashboard', '/admin/dashboard', '/zelador/dashboard'];
  if (hiddenPaths.includes(location.pathname)) return null;

  const topClass = FEATURE_THEME_TOGGLE
    ? 'top-[calc(max(1rem,env(safe-area-inset-top))+3.25rem)]'
    : 'top-[max(1rem,env(safe-area-inset-top))]';

  return (
    <button
      type="button"
      onClick={logout}
      className={`fixed right-4 z-[119] ${topClass} inline-flex h-10 items-center gap-2 rounded-full border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 shadow-lg transition-colors hover:bg-red-50`}
      aria-label="Sair da sessão"
      title="Sair"
    >
      <LogOut size={16} />
      <span>Sair</span>
    </button>
  );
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
        {FEATURE_THEME_TOGGLE && <ThemeToggle />}
        <FloatingLogout />
        <Routes>
          <Route path="/" element={<LoginEntry />} />
          <Route path="/register" element={<RegisterEntry />} />
          <Route path="/recuperar-senha" element={<RecuperarSenha />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route
            path="/dashboard"
            element={
              FEATURE_MORADOR_MODULE ? (
                <PrivateRoute roles={['MORADOR']}>
                  <Dashboard />
                </PrivateRoute>
              ) : (
                <RoleHomeRedirect />
              )
            }
          />
          <Route path="/admin/dashboard" element={<PrivateRoute roles={['ADMIN']}><Dashboard /></PrivateRoute>} />
          <Route path="/admin/solicitacoes-zelador" element={<PrivateRoute roles={['ADMIN']}><AdminSolicitacoesZelador /></PrivateRoute>} />
          <Route path="/zelador/dashboard" element={<PrivateRoute roles={['ZELADOR']}><ZeladorDashboard /></PrivateRoute>} />
          <Route path="/zelador/solicitacoes" element={<PrivateRoute roles={['ZELADOR']}><ZeladorSolicitacoes /></PrivateRoute>} />
          <Route path="/ocorrencias" element={<PrivateRoute roles={ocorrenciasRoles}><Ocorrencias /></PrivateRoute>} />
          <Route path="/ouvidoria" element={<PrivateRoute roles={ouvidoriaRoles}><Ouvidoria /></PrivateRoute>} />
          <Route path="/zeladoria" element={<PrivateRoute roles={['ADMIN', 'ZELADOR']}><Zeladoria /></PrivateRoute>} />
          <Route path="/admin/servicos-agendados" element={<PrivateRoute roles={['ADMIN']}><ServicosAgendados /></PrivateRoute>} />
          <Route path="/anuncios" element={<PrivateRoute roles={anunciosRoles}><Anuncios /></PrivateRoute>} />
          <Route path="/morador/avisos" element={<PrivateRoute roles={moradorAvisosRoles}><MoradorAvisos /></PrivateRoute>} />

          <Route path="/admin/usuarios" element={<PrivateRoute roles={['ADMIN']}><AdminUsers /></PrivateRoute>} />
          <Route path="/admin/comunicados" element={<PrivateRoute roles={['ADMIN']}><AdminComunicados /></PrivateRoute>} />
          <Route path="/admin/anuncios" element={<PrivateRoute roles={['ADMIN']}><AdminAnuncios /></PrivateRoute>} />

          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
