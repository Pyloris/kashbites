import React, { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes/index.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { appConfig } from './config/app-config.js';
import { initGA, initMetaPixel } from './helpers/analytics.js';

export default function App() {
  useEffect(() => {
    if (appConfig.analytics.gaMeasurementId) {
      initGA(appConfig.analytics.gaMeasurementId);
    }
    if (appConfig.analytics.metaPixelId) {
      initMetaPixel(appConfig.analytics.metaPixelId);
    }
  }, []);

  return (
    <AuthProvider>
      <SettingsProvider>
        <CartProvider>
          <RouterProvider router={router} />
        </CartProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
