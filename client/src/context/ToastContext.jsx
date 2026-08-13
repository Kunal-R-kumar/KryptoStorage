import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Toast } from '../components/ui';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const showToast = (title, body, type = 'info') => {
    setToast({ title, body, type });
    window.setTimeout(() => setToast(null), 4500);
  };
  const value = useMemo(() => ({
    show: showToast
  }), []);

  useEffect(() => {
    const handler = (event) => showToast(event.detail.title, event.detail.body, event.detail.type);
    window.addEventListener('kryptostorage-toast', handler);
    return () => window.removeEventListener('kryptostorage-toast', handler);
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
