import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import App from './App';
import './styles/global.css';

// Rendered directly without React 18 StrictMode so React Router v5 listeners stay reliable
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
