import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootElement = document.getElementById('root')!;
const appTree = (
  <StrictMode>
    <App />
  </StrictMode>
);

const inboxHost = location.hostname === 'inbox360.unikorn360.com';
const inboxRoute = location.pathname === '/admin' && new URLSearchParams(location.search).get('view') === 'inbox360';
const isClientPortalRoute = ['/admin', '/creators/apply', '/creators/success', '/creators/status', '/quote-success'].some(
  (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
);
if (inboxHost || inboxRoute) {
  document.title = 'Inbox360 | UNIKORN360';
  rootElement.textContent = 'Opening Inbox360…';
  import('./pages/Inbox360').then(({ Inbox360 }) => {
    createRoot(rootElement).render(<Inbox360 />);
  }).catch(() => { rootElement.textContent = 'Inbox360 could not load. Please refresh.'; });
} else if (rootElement.firstElementChild && !isClientPortalRoute) {
  hydrateRoot(rootElement, appTree);
} else {
  createRoot(rootElement).render(appTree);
}

