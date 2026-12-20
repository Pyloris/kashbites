import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store/index.js';
import App from './App.jsx';
import { appConfig } from './config/app-config.js';
import { initMetaPixel } from './helpers/analytics.js';
import './index.css';

if (appConfig.analytics.metaPixelId) {
  initMetaPixel(appConfig.analytics.metaPixelId);
}

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <App />
  </Provider>
);
