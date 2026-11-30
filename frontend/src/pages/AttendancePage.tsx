import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAttendanceLogsQuery, useAttendanceSummaryQuery } from "../hooks/useQueries";
import { CheckInWidget } from "../components/CheckInWidget";
import { TableSkeletonRows } from "../components/Skeletons";
import type { CalendarDayStatus } from "../types";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const heatmapCellColor: Record<CalendarDayStatus, string> = {
  PRESENT: "bg-emerald-100 border-emerald-300 text-emerald-900",
  LATE: "bg-amber-100 border-amber-300 text-amber-900",
  HALF_DAY: "bg-brand-100 border-brand-300 text-brand-900",
  WEEKEND: "bg-slate-100/70 border-slate-200/70 text-slate-400",
  ABSENT: "bg-white border-slate-200 text-slate-500",
};

export const AttendancePage: React.FC = () => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data: summary, isLoading: summaryLoading } = useAttendanceSummaryQuery(month, year);
  const { data: logs, isLoading: logsLoading } = useAttendanceLogsQuery({ month, year });

  const shiftMonth = (delta: number) => {
    const next = new Date(year, month - 1 + delta, 1);
    setMonth(next.getMonth() + 1);
    setYear(next.getFullYear());
  };

  const leadingBlanks = summary?.days.length ? summary.days[0].weekday : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance</h1>
          <p className="mt-1 text-sm text-slate-500">
            Daily shift clock-in/out (auto-flagged Late after 9:30 AM) and monthly calendar heatmap.
          </p>
        </div>
        <CheckInWidget today={summary?.today ?? null} />
      </div>

      {/* Calendar Heatmap Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => shiftMonth(-1)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="min-w-[150px] text-center text-base font-semibold text-slate-900">
              {MONTHS[month - 1]} {year}
            </h2>
            <button
              onClick={() => shiftMonth(1)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {summary && (
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 tabular-nums">
              <span>
                Present: <strong className="text-emerald-700">{summary.stats.present_days}</strong>
              </span>
              <span>
                Late: <strong className="text-amber-700">{summary.stats.late_days}</strong>
              </span>
              <span>
                Half Day: <strong className="text-brand-700">{summary.stats.half_days}</strong>
              </span>
              <span>
                Total Logged: <strong className="text-slate-900">{summary.stats.total_hours}h</strong>
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-400">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        {summaryLoading ? (
          <div className="mt-2 grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, idx) => (
              <div key={idx} className="h-16 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="mt-1 grid grid-cols-7 gap-2">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="h-16" />
            ))}
            {summary?.days.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.status}${
                  day.total_minutes ? ` (${Math.floor(day.total_minutes / 60)}h ${day.total_minutes % 60}m)` : ""
                }`}
                className={`flex h-16 flex-col justify-between rounded-lg border p-2 text-left transition-colors ${
                  heatmapCellColor[day.status]
                }`}
              >
                <span className="text-xs font-semibold tabular-nums">{day.day}</span>
                <span className="truncate text-[10px] font-semibold uppercase tracking-wide">
                  {day.status === "ABSENT" || day.status === "WEEKEND"
                    ? ""
                    : day.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attendance Logs Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Shift Logs</h2>
          <p className="text-xs text-slate-500">Scoped by your workspace role</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Check In</th>
                <th className="px-4 py-3">Check Out</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logsLoading ? (
                <TableSkeletonRows rows={6} cols={6} />
              ) : logs && logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id} className="h-[56px] hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{log.employee_name}</p>
                      <p className="text-xs text-slate-500">{log.department_name || "General"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 tabular-nums">
                      {log.date}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {new Date(log.check_in).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {log.check_out
                        ? new Date(log.check_out).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800 tabular-nums">
                      {log.total_minutes > 0
                        ? `${Math.floor(log.total_minutes / 60)}h ${log.total_minutes % 60}m`
                        : "Active"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          log.status === "PRESENT"
                            ? "bg-emerald-50 text-emerald-700"
                            : log.status === "LATE"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-brand-50 text-brand-700"
                        }`}
                      >
                        {log.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    No attendance logs recorded for {MONTHS[month - 1]} {year}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
