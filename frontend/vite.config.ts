import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

function normalizeId(id: string) {
  return id.replace(/\\/g, '/');
}

function resolveManualChunk(id: string) {
  const normalizedId = normalizeId(id);

  if (normalizedId.includes('/node_modules/')) {
    if (
      normalizedId.includes('/react/') ||
      normalizedId.includes('/react-dom/') ||
      normalizedId.includes('/scheduler/')
    ) {
      return 'react-vendor';
    }

    if (
      normalizedId.includes('/react-router-dom/') ||
      normalizedId.includes('/react-router/') ||
      normalizedId.includes('/react-hook-form/') ||
      normalizedId.includes('/@hookform/resolvers/') ||
      normalizedId.includes('/zod/')
    ) {
      return 'forms-router-vendor';
    }

    if (
      normalizedId.includes('/lucide-react/') ||
      normalizedId.includes('/clsx/') ||
      normalizedId.includes('/tailwind-merge/')
    ) {
      return 'ui-vendor';
    }

    if (normalizedId.includes('/@capacitor/')) {
      return 'capacitor-vendor';
    }

    return 'vendor';
  }

  if (normalizedId.includes('/src/pages/Login.tsx') ||
      normalizedId.includes('/src/pages/Register.tsx') ||
      normalizedId.includes('/src/pages/RecuperarSenha.tsx') ||
      normalizedId.includes('/src/pages/ResetPassword.tsx')) {
    return 'auth-pages';
  }

  if (
    normalizedId.includes('/src/pages/MoradorAvisos.tsx') ||
    normalizedId.includes('/src/pages/MoradorPortalHome.tsx') ||
    normalizedId.includes('/src/pages/Dashboard.tsx') ||
    normalizedId.includes('/src/pages/LazerCondominio.tsx') ||
    normalizedId.includes('/src/pages/RegimentoInterno.tsx') ||
    normalizedId.includes('/src/pages/Ocorrencias.tsx') ||
    normalizedId.includes('/src/pages/Ouvidoria.tsx') ||
    normalizedId.includes('/src/pages/Anuncios.tsx')
  ) {
    return 'condominio-pages';
  }

  if (
    normalizedId.includes('/src/pages/Zeladoria.tsx') ||
    normalizedId.includes('/src/pages/ZeladorDashboard.tsx') ||
    normalizedId.includes('/src/pages/ZeladorSolicitacoes.tsx') ||
    normalizedId.includes('/src/pages/ServicosAgendados.tsx') ||
    normalizedId.includes('/src/pages/ZeladorEstoque.tsx')
  ) {
    return 'operacao-pages';
  }

  if (
    normalizedId.includes('/src/pages/Admin') ||
    normalizedId.includes('/src/pages/PlatformCondominios.tsx') ||
    normalizedId.includes('/src/pages/Cameras.tsx')
  ) {
    return 'admin-pages';
  }

  return undefined;
}

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [tailwindcss(), autoprefixer()],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          return resolveManualChunk(id);
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
