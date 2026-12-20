import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes/index.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';

export default function App() {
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
