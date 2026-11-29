import { useState, useCallback, useRef, useEffect } from 'react';

let toastIdCounter = 0;

/**
 * Toast state management hook.
 * @returns {{ toasts: Array, addToast: Function, removeToast: Function }}
 */
export function useToast() {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timerId = timersRef.current.get(id);
    if (timerId) {
      clearTimeout(timerId);
      timersRef.current.delete(id);
    }
  }, []);

  const addToast = useCallback(
    (message, type = 'info') => {
      const id = ++toastIdCounter;
      const toast = { id, message, type };
      setToasts((prev) => [...prev, toast]);

      const timerId = setTimeout(() => {
        removeToast(id);
      }, 4000);

      timersRef.current.set(id, timerId);
      return id;
    },
    [removeToast]
  );

  // Cleanup all timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  return { toasts, addToast, removeToast };
}

export default useToast;
