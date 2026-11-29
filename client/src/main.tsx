import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Library styles first so the app's global tokens and component styles can extend them.
import 'myralios-ui/styles.css';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
