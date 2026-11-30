import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { LeaveStatus } from "../types";
import { WORKPULSE_EASE } from "./MotionPrimitives";

const styles: Record<LeaveStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200/80",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

const dots: Record<LeaveStatus, string> = {
  PENDING: "bg-amber-500",
  APPROVED: "bg-emerald-500",
  REJECTED: "bg-rose-500",
};

export const LeaveStatusBadge: React.FC<{ status: LeaveStatus }> = ({ status }) => {
  const reduced = useReducedMotion();

  return (
    <motion.span
      key={status}
      initial={reduced ? false : { scale: 0.92, opacity: 0.7 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.2, ease: WORKPULSE_EASE }}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {status}
    </motion.span>
  );
};
