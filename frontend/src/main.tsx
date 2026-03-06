import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App' // Aqui ele importa o seu arquivo App.tsx
import './index.css'    // Importa os estilos do Tailwind
import { ThemeProvider } from './context/ThemeContext'

const rootElement = document.getElementById('root');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
)
