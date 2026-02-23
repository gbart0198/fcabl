/* @refresh reload */
import { render } from 'solid-js/web';
import { ClerkProvider } from 'clerk-solidjs';
import './index.css';
import App from './App';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root element not found');
}

render(
  () => (
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
      <App />
    </ClerkProvider>
  ),
  root,
);
