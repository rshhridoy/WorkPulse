import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogIn, LogOut, CheckCircle2 } from "lucide-react";
import { useCheckInMutation, useCheckOutMutation } from "../hooks/useQueries";
import { useWebSocket } from "../hooks/useWebSocket";
import { WORKPULSE_EASE } from "./MotionPrimitives";

interface TodayAttendance {
  check_in: string;
  check_out: string | null;
  status: string;
  total_minutes: number;
}

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

export const CheckInWidget: React.FC<{ today: TodayAttendance | null }> = ({ today }) => {
  const checkIn = useCheckInMutation();
  const checkOut = useCheckOutMutation();
  const { pushLocalToast } = useWebSocket();
  const reduced = useReducedMotion();

  const isClockedIn = Boolean(today && !today.check_out);
  const isCompleted = Boolean(today && today.check_out);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!today) {
      setElapsedSeconds(0);
      return;
    }
    if (today.check_out) {
      setElapsedSeconds(today.total_minutes * 60);
      return;
    }

    const startMs = new Date(today.check_in).getTime();
    const update = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [today]);

  const handleToggle = async () => {
    try {
      if (!today) {
        const res = await checkIn.mutateAsync();
        pushLocalToast({
          title: res.status === "LATE" ? "Checked In (Late)" : "Shift Started",
          message: `Clocked in at ${new Date(res.check_in).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}.`,
          variant: res.status === "LATE" ? "warning" : "success",
        });
      } else if (!today.check_out) {
        const res = await checkOut.mutateAsync();
        pushLocalToast({
          title: "Shift Ended",
          message: `Logged ${Math.floor(res.total_minutes / 60)}h ${res.total_minutes % 60}m today.`,
          variant: "success",
        });
      }
    } catch (err: any) {
      pushLocalToast({
        title: "Attendance Error",
        message: err?.response?.data?.detail || "Unable to update attendance.",
        variant: "warning",
      });
    }
  };

  const isPending = checkIn.isPending || checkOut.isPending;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="relative flex h-3 w-3 items-center justify-center">
          {isClockedIn && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          )}
          <span
            className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
              isClockedIn
                ? "bg-emerald-500"
                : isCompleted
                ? "bg-brand-500"
                : "bg-slate-300"
            }`}
          />
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {isClockedIn ? "Active Shift" : isCompleted ? "Shift Complete" : "Not Clocked In"}
          </p>
          <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
            {formatDuration(elapsedSeconds)}
          </p>
        </div>
      </div>

      <button
        onClick={handleToggle}
        disabled={isCompleted || isPending}
        className={`relative inline-flex min-w-[132px] items-center justify-center gap-2 overflow-hidden rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 disabled:cursor-not-allowed ${
          isCompleted
            ? "bg-slate-200 text-slate-600"
            : isClockedIn
            ? "bg-rose-600 hover:bg-rose-700"
            : "bg-emerald-600 hover:bg-emerald-700"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isCompleted ? "done" : isClockedIn ? "out" : "in"}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: WORKPULSE_EASE }}
            className="inline-flex items-center gap-1.5"
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Logged
              </>
            ) : isClockedIn ? (
              <>
                <LogOut className="h-4 w-4" />
                Check Out
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Check In
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
};
