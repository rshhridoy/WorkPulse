import React, { useState } from "react";
import { Plus, Eye } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import {
  useCreateLeaveMutation,
  useLeaveBalanceQuery,
  useLeavesQuery,
  useReviewLeaveMutation,
} from "../hooks/useQueries";
import { useWebSocket } from "../hooks/useWebSocket";
import { LeaveStatusBadge } from "../components/LeaveStatusBadge";
import { LeaveReviewDrawer } from "../components/LeaveReviewDrawer";
import { LeaveRequestModal } from "../components/LeaveRequestModal";
import { TableSkeletonRows } from "../components/Skeletons";
import type { LeaveRequest, LeaveStatus } from "../types";

export const LeavesPage: React.FC = () => {
  const { user } = useAuth();
  const { pushLocalToast } = useWebSocket();

  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: balance } = useLeaveBalanceQuery();
  const { data: leaves, isLoading } = useLeavesQuery(
    statusFilter ? { status: statusFilter } : undefined
  );
  const createLeave = useCreateLeaveMutation();
  const reviewLeave = useReviewLeaveMutation();

  const canReviewLeave = (leave: LeaveRequest) =>
    Boolean(
      user &&
        (user.role === "ADMIN" || user.role === "MANAGER") &&
        leave.employee !== user.id
    );

  const handleCreate = async (payload: Parameters<typeof createLeave.mutateAsync>[0]) => {
    setFormError(null);
    try {
      await createLeave.mutateAsync(payload);
      setModalOpen(false);
      pushLocalToast({
        title: "Leave Submitted",
        message: "Your manager has been notified in real time.",
        variant: "success",
      });
    } catch (err: any) {
      const data = err?.response?.data;
      const firstErr =
        typeof data === "string"
          ? data
          : data?.detail ||
            Object.values(data || {})
              .flat()
              .join(" ") ||
            "Could not submit leave request.";
      setFormError(firstErr);
    }
  };

  const handleReview = async (
    status: Extract<LeaveStatus, "APPROVED" | "REJECTED">,
    review_note: string
  ) => {
    if (!selectedLeave) return;
    const targetId = selectedLeave.id;
    setSelectedLeave(null);
    try {
      await reviewLeave.mutateAsync({ id: targetId, status, review_note });
      pushLocalToast({
        title: `Leave ${status === "APPROVED" ? "Approved" : "Rejected"}`,
        message: "Balance updated atomically and employee notified.",
        variant: status === "APPROVED" ? "success" : "warning",
      });
    } catch (err: any) {
      pushLocalToast({
        title: "Review Failed",
        message: err?.response?.data?.detail || "Unable to review leave request.",
        variant: "warning",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Leave Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atomic leave balance deductions, overlap validation, and real-time manager approvals.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Request Leave
        </button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Annual Remaining", value: balance?.annual_remaining ?? "—", accent: "text-brand-600" },
          { label: "Sick Remaining", value: balance?.sick_remaining ?? "—", accent: "text-emerald-600" },
          { label: "Casual Remaining", value: balance?.casual_remaining ?? "—", accent: "text-amber-600" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {card.label}
            </p>
            <p className={`mt-2 text-2xl font-bold tabular-nums ${card.accent}`}>
              {card.value}{" "}
              <span className="text-sm font-medium text-slate-400">days</span>
            </p>
          </div>
        ))}
      </div>

      {/* Filters & Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {["", "PENDING", "APPROVED", "REJECTED"].map((st) => (
              <button
                key={st || "ALL"}
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? "bg-slate-900 dark:bg-brand-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {st || "All Requests"}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400">Click any row to inspect or review</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Leave Type</th>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={6} cols={6} />
              ) : leaves && leaves.length > 0 ? (
                leaves.map((leave) => (
                  <tr
                    key={leave.id}
                    onClick={() => setSelectedLeave(leave)}
                    className="h-[56px] cursor-pointer transition-colors hover:bg-slate-50/90"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{leave.employee_name}</p>
                      <p className="text-xs text-slate-500">{leave.department_name || "General"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {leave.leave_type}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {leave.start_date} → {leave.end_date}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900 tabular-nums">
                      {leave.days_count}
                    </td>
                    <td className="px-4 py-3">
                      <LeaveStatusBadge status={leave.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLeave(leave);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {canReviewLeave(leave) && leave.status === "PENDING" ? "Review" : "Inspect"}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    No leave requests match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LeaveReviewDrawer
        leave={selectedLeave}
        canReview={selectedLeave ? canReviewLeave(selectedLeave) : false}
        isSubmitting={reviewLeave.isPending}
        onClose={() => setSelectedLeave(null)}
        onReview={handleReview}
      />

      <LeaveRequestModal
        open={modalOpen}
        isSubmitting={createLeave.isPending}
        errorMessage={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
};
