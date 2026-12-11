import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Gaya global harus dimuat lebih dulu daripada gaya user/admin (urutan cascade).
import './styles/index.css';
import App from './App';

// Kompatibel dengan tautan lama /admin
if (location.pathname.replace(/\/+$/, '') === '/admin') history.replaceState(null, '', '/#/admin');

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
