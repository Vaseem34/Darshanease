import React from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import DarshanChatbot from './components/common/DarshanChatbot';
import SplashLoader from './components/common/SplashLoader';
import ScrollProgress from './components/common/ScrollProgress';
import ScrollToTopButton from './components/common/ScrollToTopButton';
import AppRoutes from './routes/AppRoutes';

const AnimatedLayout = () => {
  const location = useLocation();

  return (
    <div className="d-flex flex-column min-vh-100">
      <ScrollProgress />
      <SplashLoader />
      <Navbar />
      <main key={location.pathname} className="flex-grow-1 de-page-transition">
        <AppRoutes />
      </main>
      <Footer />
      <ScrollToTopButton />
      <DarshanChatbot />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AnimatedLayout />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
