import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { isNativeApp } from './mobile/nativeBridge';
import './index.css';

// Register offline service worker on Web/PWA (skip inside native Capacitor WebView)
if (
  import.meta.env.PROD &&
  !isNativeApp() &&
  'serviceWorker' in navigator &&
  window.location.protocol.startsWith('http')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore SW registration failure in unsupported contexts
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
