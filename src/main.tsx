import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/Developer/ErrorBoundary.tsx';
import './index.css';

// Strict Privacy Protection Shield: Override geolocation access
if (typeof window !== 'undefined' && window.navigator) {
  try {
    Object.defineProperty(window.navigator, 'geolocation', {
      value: {
        getCurrentPosition: (_success: any, error?: any) => {
          if (error) {
            error({ code: 1, message: "Akses lokasi/IP address ditolak demi menjaga privasi pengguna offline & online." });
          }
        },
        watchPosition: (_success: any, error?: any) => {
          if (error) {
            error({ code: 1, message: "Akses lokasi/IP address ditolak demi menjaga privasi pengguna offline & online." });
          }
          return 0;
        },
        clearWatch: () => {}
      },
      writable: false,
      configurable: false
    });
  } catch (err) {
    console.warn("Gagal mengunci geolocation API:", err);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
