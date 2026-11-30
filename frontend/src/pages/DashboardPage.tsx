import React from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Clock,
  CalendarClock,
  DollarSign,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useDashboardQuery, useLeavesQuery } from "../hooks/useQueries";
import {
  AnimatedCounter,
  KpiCardMotion,
  KpiStaggerGrid,
} from "../components/MotionPrimitives";
import { KpiSkeletonGrid, TableSkeletonRows } from "../components/Skeletons";
import { CheckInWidget } from "../components/CheckInWidget";
import { LeaveStatusBadge } from "../components/LeaveStatusBadge";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { data: summary, isLoading } = useDashboardQuery();
  const { data: recentLeaves, isLoading: leavesLoading } = useLeavesQuery({ status: "PENDING" });

  const kpis = summary?.kpis;
  const maxBar = Math.max(
    1,
    ...(summary?.attendance_trend.map((d) => d.present + d.late + d.half_day) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.full_name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.role === "ADMIN"
              ? "Organization-wide attendance, leave approvals, and payroll overview."
              : user?.role === "MANAGER"
              ? "Monitor your team's live shift status and pending time-off requests."
              : "Track your shift hours, leave balances, and monthly payslips."}
          </p>
        </div>

        <CheckInWidget today={summary?.today_attendance ?? null} />
      </div>

      {isLoading || !kpis ? (
        <KpiSkeletonGrid count={4} />
      ) : (
        <KpiStaggerGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCardMotion className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {user?.role === "EMPLOYEE" ? "Annual Leave Left" : "Active Headcount"}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              <AnimatedCounter
                value={
                  user?.role === "EMPLOYEE" ? kpis.annual_leave_remaining : kpis.headcount
                }
                suffix={user?.role === "EMPLOYEE" ? " days" : ""}
              />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {user?.role === "EMPLOYEE"
                ? `${kpis.sick_leave_remaining} sick · ${kpis.casual_leave_remaining} casual`
                : `${kpis.present_today} clocked in today`}
            </p>
          </KpiCardMotion>

          <KpiCardMotion className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Present Today
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              <AnimatedCounter value={kpis.present_today} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {kpis.late_today} late arrival{kpis.late_today === 1 ? "" : "s"} after 9:30 AM
            </p>
          </KpiCardMotion>

          <KpiCardMotion className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Leaves
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <CalendarClock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              <AnimatedCounter value={kpis.pending_leaves} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Awaiting manager review
            </p>
          </KpiCardMotion>

          <KpiCardMotion className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {user?.role === "ADMIN" ? "Monthly Payroll" : "YTD Net Payslips"}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              <AnimatedCounter value={kpis.monthly_payroll_total} prefix="$" />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Net disbursed / generated
            </p>
          </KpiCardMotion>
        </KpiStaggerGrid>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 7-Day Attendance Activity */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">7-Day Attendance Pulse</h2>
              <p className="text-xs text-slate-500">On-time vs late check-ins</p>
            </div>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Heatmap
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 flex h-44 items-end justify-between gap-2">
            {(summary?.attendance_trend ?? []).map((day) => {
              const total = day.present + day.late + day.half_day;
              const pct = Math.max(8, Math.round((total / maxBar) * 100));
              return (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-32 w-full flex-col justify-end overflow-hidden rounded-md bg-slate-100">
                    <div
                      style={{ height: `${total === 0 ? 0 : pct}%` }}
                      className="flex w-full flex-col justify-end transition-all duration-300"
                    >
                      {day.late > 0 && (
                        <div
                          style={{ flexGrow: day.late }}
                          className="w-full bg-amber-400"
                          title={`Late: ${day.late}`}
                        />
                      )}
                      {day.present > 0 && (
                        <div
                          style={{ flexGrow: day.present }}
                          className="w-full bg-emerald-500"
                          title={`Present: ${day.present}`}
                        />
                      )}
                      {day.half_day > 0 && (
                        <div
                          style={{ flexGrow: day.half_day }}
                          className="w-full bg-brand-500"
                          title={`Half day: ${day.half_day}`}
                        />
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Present
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Late
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-500" /> Half Day
            </span>
          </div>
        </div>

        {/* Pending Leaves Queue */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Pending Leave Queue</h2>
              <p className="text-xs text-slate-500">
                Real-time leave requests awaiting review
              </p>
            </div>
            <Link
              to="/leaves"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Manage all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leavesLoading ? (
                  <TableSkeletonRows rows={4} cols={4} />
                ) : recentLeaves && recentLeaves.length > 0 ? (
                  recentLeaves.slice(0, 5).map((leave) => (
                    <tr key={leave.id} className="h-[56px] hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{leave.employee_name}</p>
                        <p className="text-xs text-slate-500">{leave.department_name || "General"}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {leave.leave_type} ({leave.days_count}d)
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                        {leave.start_date} → {leave.end_date}
                      </td>
                      <td className="px-4 py-3">
                        <LeaveStatusBadge status={leave.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                      <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500" />
                      No pending leave requests.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
