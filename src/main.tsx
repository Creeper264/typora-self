import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Import styles
import './styles/globals.css';
import './styles/editor.css';
import './styles/themes/light.css';
import './styles/themes/dark.css';
import './styles/themes/github.css';

// Import i18n
import './i18n';

// Wait for DOM ready
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
