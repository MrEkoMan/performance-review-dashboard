import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Alert, Snackbar } from "@mui/material";

// ToastContext carries a default no-op implementation so components outside
// a provider (unit tests, storybook-style usage) never crash on showToast.
const ToastContext = createContext({
  showToast: () => {},
});

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext);
}

let nextToastId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, severity = "success") => {
    if (!message) {
      return;
    }
    const id = nextToastId++;
    setToasts((current) => [...current, { id, message, severity }]);
    // Auto-dismiss keeps capture flows moving; errors stay a bit longer so
    // they can be read before vanishing.
    const duration = severity === "error" ? 6000 : 3500;
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, duration);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.map((toast, index) => (
        <Snackbar
          key={toast.id}
          open
          autoHideDuration={toast.severity === "error" ? 6000 : 3500}
          onClose={() =>
            setToasts((current) => current.filter((item) => item.id !== toast.id))
          }
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          sx={{ bottom: { xs: 16, sm: 16 + index * 56 } }}
        >
          <Alert
            severity={toast.severity}
            variant="filled"
            onClose={() =>
              setToasts((current) => current.filter((item) => item.id !== toast.id))
            }
            sx={{ minWidth: 260 }}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      ))}
    </ToastContext.Provider>
  );
}

export default ToastProvider;
