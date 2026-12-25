import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { pwaUpdater } from './utils/pwaUpdate';
import './styles/global.css';
import './styles/englishIsland.css';

// 仅在生产构建的 http(s) 环境注册 Service Worker；更新由页面提示，用户确认后再接管
pwaUpdater.init();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
