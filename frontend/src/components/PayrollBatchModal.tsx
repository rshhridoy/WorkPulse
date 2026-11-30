import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { X, Play, Sparkles } from "lucide-react";
import { useGeneratePayrollMutation } from "../hooks/useQueries";
import { useWebSocket } from "../hooks/useWebSocket";
import { WORKPULSE_EASE } from "./MotionPrimitives";

const checkmarkDrawVariants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: { pathLength: 1, opacity: 1 },
} as unknown as Variants;

interface PayrollBatchModalProps {
  open: boolean;
  defaultMonth: number;
  defaultYear: number;
  onClose: () => void;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type BatchStage = "configure" | "running" | "completed";

export const PayrollBatchModal: React.FC<PayrollBatchModalProps> = ({
  open,
  defaultMonth,
  defaultYear,
  onClose,
}) => {
  const [month, setMonth] = useState(defaultMonth);
  const [year, setYear] = useState(defaultYear);
  const [stage, setStage] = useState<BatchStage>("configure");
  const [summaryText, setSummaryText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generateMutation = useGeneratePayrollMutation();
  const { lastPayrollEvent, clearLastPayrollEvent } = useWebSocket();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (open) {
      setMonth(defaultMonth);
      setYear(defaultYear);
      setStage("configure");
      setSummaryText("");
      setErrorMsg(null);
      clearLastPayrollEvent();
    }
  }, [open, defaultMonth, defaultYear, clearLastPayrollEvent]);

  // Transition running -> completed when WebSocket signals payroll.completed
  useEffect(() => {
    if (stage === "running" && lastPayrollEvent?.type === "payroll.completed") {
      setSummaryText(lastPayrollEvent.message || "All payslips generated successfully.");
      setStage("completed");
    }
  }, [stage, lastPayrollEvent]);

  const handleRun = async () => {
    setErrorMsg(null);
    clearLastPayrollEvent();
    setStage("running");
    try {
      const res = await generateMutation.mutateAsync({ month, year });
      // Free-tier eager mode completes synchronously inside the request;
      // ensure the progress bar transitions cleanly to the SVG checkmark even if WS reconnected
      if (res.completed) {
        window.setTimeout(() => {
          setSummaryText((prev) => prev || res.summary || "All payslips generated successfully.");
          setStage("completed");
        }, 450);
      }
    } catch (err: any) {
      setStage("configure");
      setErrorMsg(err?.response?.data?.detail || "Failed to queue payroll generation.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={stage !== "running" ? onClose : undefined}
            className="fixed inset-0 bg-black/45 dark:bg-black/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: WORKPULSE_EASE }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-600" />
                <h2 className="text-base font-semibold text-slate-900">Run Monthly Payroll</h2>
              </div>
              {stage !== "running" && (
                <button
                  onClick={onClose}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="px-6 py-6">
              {stage === "configure" && (
                <div className="space-y-4">
                  {errorMsg && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {errorMsg}
                    </div>
                  )}
                  <p className="text-sm text-slate-600">
                    Dispatch an async Celery batch worker to calculate net salaries, apply approved
                    unpaid leave deductions, and generate PDF payslips for all active employees.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Month</label>
                      <select
                        value={month}
                        onChange={(e) => setMonth(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      >
                        {MONTHS.map((name, idx) => (
                          <option key={name} value={idx + 1}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Year</label>
                      <input
                        type="number"
                        min={2020}
                        max={2100}
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2.5 pt-3">
                    <button
                      onClick={onClose}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleRun}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-brand-500"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Generate Payslips
                    </button>
                  </div>
                </div>
              )}

              {stage === "running" && (
                <div className="py-4 text-center">
                  <p className="text-sm font-semibold text-slate-900">
                    Processing {MONTHS[month - 1]} {year} Payroll...
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Celery worker is calculating deductions & rendering PDF payslips.
                  </p>
                  <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-1/2 rounded-full bg-brand-600 animate-indeterminate" />
                  </div>
                </div>
              )}

              {stage === "completed" && (
                <div className="flex flex-col items-center py-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                    <svg
                      viewBox="0 0 52 52"
                      className="h-10 w-10 text-emerald-600"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <motion.circle
                        cx="26"
                        cy="26"
                        r="22"
                        variants={checkmarkDrawVariants}
                        initial={reduced ? "visible" : "hidden"}
                        animate="visible"
                        transition={{ duration: 0.24, ease: WORKPULSE_EASE }}
                        className="stroke-emerald-200"
                      />
                      <motion.path
                        d="M15 27.2 L22.5 34.5 L37.5 18.5"
                        variants={checkmarkDrawVariants}
                        initial={reduced ? "visible" : "hidden"}
                        animate="visible"
                        transition={{ duration: 0.28, delay: 0.08, ease: WORKPULSE_EASE }}
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    Payroll Batch Complete
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{summaryText}</p>
                  <button
                    onClick={onClose}
                    className="mt-5 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    View Payslips
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
