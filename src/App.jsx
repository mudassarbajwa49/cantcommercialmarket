import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { DataCacheProvider } from './contexts/DataCacheContext';
import AppRouter from './routes/AppRouter';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataCacheProvider>
          <AppRouter />
          <Toaster position="top-right" />
        </DataCacheProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
