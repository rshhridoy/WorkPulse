import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { useWebSocket } from "../hooks/useWebSocket";
import { WORKPULSE_EASE } from "./MotionPrimitives";

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useWebSocket();
  const reduced = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-5 top-5 z-50 flex w-full max-w-sm flex-col gap-2.5"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.variant === "success"
              ? CheckCircle2
              : toast.variant === "warning"
              ? AlertTriangle
              : Bell;
          const accent =
            toast.variant === "success"
              ? "text-emerald-600 bg-emerald-50"
              : toast.variant === "warning"
              ? "text-amber-600 bg-amber-50"
              : "text-brand-600 bg-brand-50";
          const barColor =
            toast.variant === "success"
              ? "bg-emerald-500"
              : toast.variant === "warning"
              ? "bg-amber-500"
              : "bg-brand-600";

          return (
            <motion.div
              key={toast.id}
              layout
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: 40 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: 40 }}
              transition={{ duration: 0.22, ease: WORKPULSE_EASE }}
              className="pointer-events-auto relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5"
            >
              <div className="flex items-start gap-3 p-3.5">
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.message}</p>
                </div>
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: toast.durationMs / 1000, ease: "linear" }}
                style={{ transformOrigin: "left" }}
                className={`h-0.5 w-full ${barColor}`}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
