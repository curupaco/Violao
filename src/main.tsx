import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { initTheme } from './hooks/useTheme';
import './index.css';

// Aplica o tema salvo antes da primeira renderização
initTheme();

// Registra o Service Worker gerado pelo vite-plugin-pwa (Workbox)
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
