import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppRoutes } from './routes/AppRoutes';
import { SplashIntroOverlay } from './components/common/SplashIntroOverlay';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SplashIntroOverlay />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
