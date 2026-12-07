import { createRoot } from 'react-dom/client';

import App from './App';
import { ErrorBoundary } from '@/components/error-boundary';
import { TelegramMiniAppProvider } from '@/components/TelegramMiniAppProvider';

import './index.css';

if ('serviceWorker' in navigator && window.isSecureContext) {
  const serviceWorkerUrl = import.meta.env.DEV ? '/sw.js?mode=development' : '/sw.js';
  navigator.serviceWorker.register(serviceWorkerUrl, { scope: '/' })
    .then(registration => {
      if (import.meta.env.PROD) {
        void registration.update().catch(error => {
          console.warn('PWA update check was unavailable.', error);
        });
      }
    })
    .catch(error => {
      console.warn('PWA service worker registration was unavailable.', error);
    });
}

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <TelegramMiniAppProvider>
      <App />
    </TelegramMiniAppProvider>
  </ErrorBoundary>,
);
