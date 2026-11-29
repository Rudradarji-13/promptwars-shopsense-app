import React, { createContext } from 'react';
import { useToast } from './hooks/useToast.js';
import { SkipLink } from './components/SkipLink.jsx';
import { Toast } from './components/Toast.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';

export const ToastContext = createContext({
  toasts: [],
  addToast: () => {},
  removeToast: () => {},
});

/**
 * Root ShopSense Application Component.
 */
export function App() {
  const { toasts, addToast, removeToast } = useToast();

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      <SkipLink />
      <DashboardPage />
      <Toast toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
}

export default App;
