import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useSession } from "../lib/session";

function Toast({ toast, onDismiss }) {
  const still = useReducedMotion();
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, toast.action ? 8000 : 4500);
    return () => window.clearTimeout(timer);
  }, [onDismiss, toast.action]);
  return (
    <motion.div
      layout={still ? false : "position"}
      className={`toast toast-${toast.tone}`}
      initial={{ opacity: 0, y: still ? 0 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.14 } }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
    >
      <span>{toast.message}</span>
      {toast.action && (
        <Link to={toast.action.to} onClick={onDismiss}>
          {toast.action.label}
        </Link>
      )}
      <button type="button" onClick={onDismiss} aria-label="Dismiss">
        <X size={16} aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export default function Toasts() {
  const { toasts, dismiss } = useSession();
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={() => dismiss(toast.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}
