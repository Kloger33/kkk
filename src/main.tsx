import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { PrototypeProvider } from './context/PrototypeContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <PrototypeProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
    </PrototypeProvider>
  </LanguageProvider>
);
