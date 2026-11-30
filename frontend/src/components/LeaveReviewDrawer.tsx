import React, { useState, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, Calendar, User as UserIcon, Check, Ban, FileText } from "lucide-react";
import type { LeaveRequest } from "../types";
import { LeaveStatusBadge } from "./LeaveStatusBadge";
import { WORKPULSE_EASE } from "./MotionPrimitives";

interface LeaveReviewDrawerProps {
  leave: LeaveRequest | null;
  canReview: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onReview: (status: "APPROVED" | "REJECTED", note: string) => void;
}

export const LeaveReviewDrawer: React.FC<LeaveReviewDrawerProps> = ({
  leave,
  canReview,
  isSubmitting,
  onClose,
  onReview,
}) => {
  const [reviewNote, setReviewNote] = useState("");
  const reduced = useReducedMotion();

  useEffect(() => {
    setReviewNote(leave?.review_note ?? "");
  }, [leave]);

  return (
    <AnimatePresence>
      {leave && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Blurred backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: WORKPULSE_EASE }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
          />

          {/* Slide-over drawer */}
          <motion.aside
            initial={reduced ? { opacity: 0 } : { x: "100%" }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.24, ease: WORKPULSE_EASE }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Leave Request Details</h2>
                <p className="text-xs text-slate-500">Review dates, reason, and take action</p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{leave.employee_name}</p>
                    <p className="text-xs text-slate-500">
                      {leave.department_name || "General"} · {leave.employee_email}
                    </p>
                  </div>
                </div>
                <LeaveStatusBadge status={leave.status} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Leave Type
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{leave.leave_type}</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Duration
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {leave.days_count} day{leave.days_count > 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Date Range
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-900 tabular-nums">
                  {leave.start_date} → {leave.end_date}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <FileText className="h-4 w-4 text-slate-400" />
                  Employee Reason
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{leave.reason}</p>
              </div>

              {leave.reviewed_by_name && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-700">
                    Reviewed by {leave.reviewed_by_name}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {leave.review_note || "No note added."}
                  </p>
                </div>
              )}

              {canReview && leave.status === "PENDING" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Reviewer Note (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add handover notes or approval comments..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              )}
            </div>

            {canReview && leave.status === "PENDING" && (
              <div className="flex items-center gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
                <button
                  disabled={isSubmitting}
                  onClick={() => onReview("REJECTED", reviewNote)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                >
                  <Ban className="h-4 w-4" />
                  Reject
                </button>
                <button
                  disabled={isSubmitting}
                  onClick={() => onReview("APPROVED", reviewNote)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  Approve Leave
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
