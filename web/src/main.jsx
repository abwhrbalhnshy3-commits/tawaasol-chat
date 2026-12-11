import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CallProvider } from './context/CallContext';
import { DataProvider } from './context/DataContext';
import { UIProvider } from './context/UIContext';
import './index.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <UIProvider>
      <AuthProvider>
        <DataProvider>
          <CallProvider>
            <App />
          </CallProvider>
        </DataProvider>
      </AuthProvider>
    </UIProvider>
  </BrowserRouter>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline shell is optional */
    });
  });
}
