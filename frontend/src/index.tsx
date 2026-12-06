/* @refresh reload */
// Initialize Sentry before anything else so startup errors are captured.
import './sentry';
import { render } from 'solid-js/web';
import './index.css';
import App from './App';

const root = document.getElementById('root');


if (!root) {
    throw new Error('Root element not found');
}

render(() => <App />, root);
