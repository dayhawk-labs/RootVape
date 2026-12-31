import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';
import './ui/theme.css';
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(new URL('./sw.js', document.baseURI), { scope: new URL('./', document.baseURI).pathname }).catch(() => { /* Saving and exports also work without offline installation. */ });
  });
}
