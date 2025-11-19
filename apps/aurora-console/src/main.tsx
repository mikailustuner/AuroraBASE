import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import App from './App';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // 429 (Too Many Requests) hatası için retry yapma
        if (error?.response?.status === 429) {
          return false;
        }
        // Diğer hatalar için maksimum 2 kez retry yap
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false, // Window focus olduğunda otomatik refetch yapma
      refetchOnReconnect: false, // Bağlantı yeniden kurulduğunda refetch yapma (rate limit'i azaltmak için)
      refetchOnMount: false, // Component mount olduğunda refetch yapma (cache'den kullan)
      staleTime: 60000, // 1 dakika boyunca data'yı fresh olarak kabul et
      gcTime: 300000, // 5 dakika boyunca cache'de tut (eski adı: cacheTime)
    },
  },
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
          <Toaster position="top-right" />
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>,
);