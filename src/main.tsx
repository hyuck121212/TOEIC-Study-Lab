import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); (window as any).__inst = e; });
navigator.storage?.persist?.().catch(() => {});
createRoot(document.getElementById('root')!).render(<App />);
declare const __ANDROID__: boolean;
if (!__ANDROID__ && import.meta.env.PROD) import('virtual:pwa-register').then(m => m.registerSW({ immediate: true })).catch(() => {});
