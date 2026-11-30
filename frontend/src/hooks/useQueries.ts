import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  attendanceApi,
  authApi,
  directoryApi,
  leavesApi,
  notificationsApi,
  payrollApi,
} from "../api/endpoints";
import type { LeaveRequest, LeaveStatus, LeaveType, UserRole } from "../types";

export function useDashboardQuery() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: authApi.dashboard,
    staleTime: 20_000,
  });
}

export function useAttendanceSummaryQuery(month: number, year: number, employeeId?: string) {
  return useQuery({
    queryKey: ["attendance-summary", month, year, employeeId ?? "me"],
    queryFn: () => attendanceApi.summary(month, year, employeeId),
  });
}

export function useAttendanceLogsQuery(params?: { month?: number; year?: number; status?: string }) {
  return useQuery({
    queryKey: ["attendance-logs", params],
    queryFn: () => attendanceApi.list(params),
  });
}

export function useCheckInMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: attendanceApi.checkIn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["attendance-summary"] });
      qc.invalidateQueries({ queryKey: ["attendance-logs"] });
    },
  });
}

export function useCheckOutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: attendanceApi.checkOut,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["attendance-summary"] });
      qc.invalidateQueries({ queryKey: ["attendance-logs"] });
    },
  });
}

export function useLeavesQuery(params?: { status?: string; scope?: string }) {
  return useQuery({
    queryKey: ["leaves", params],
    queryFn: () => leavesApi.list(params),
  });
}

export function useLeaveBalanceQuery(year?: number) {
  return useQuery({
    queryKey: ["leave-balance", year ?? "current"],
    queryFn: () => leavesApi.balance(year),
  });
}

export function useCreateLeaveMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      leave_type: LeaveType;
      start_date: string;
      end_date: string;
      reason: string;
    }) => leavesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leaves"] });
      qc.invalidateQueries({ queryKey: ["leave-balance"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useReviewLeaveMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      review_note,
    }: {
      id: string;
      status: Extract<LeaveStatus, "APPROVED" | "REJECTED">;
      review_note?: string;
    }) => leavesApi.review(id, { status, review_note }),
    // Optimistic UI update so LeaveStatusBadge immediately pops PENDING -> APPROVED/REJECTED
    onMutate: async ({ id, status, review_note }) => {
      await qc.cancelQueries({ queryKey: ["leaves"] });
      const previous = qc.getQueriesData<LeaveRequest[]>({ queryKey: ["leaves"] });

      qc.setQueriesData<LeaveRequest[]>({ queryKey: ["leaves"] }, (old) => {
        if (!old) return old;
        return old.map((item) =>
          item.id === id
            ? { ...item, status, review_note: review_note ?? item.review_note }
            : item
        );
      });

      return { previous };
    },
    onError: (_err, _vars, context) => {
      context?.previous.forEach(([key, data]) => {
        qc.setQueryData(key, data);
      });
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["leaves"] });
      qc.invalidateQueries({ queryKey: ["leave-balance"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function usePayrollQuery(params?: { month?: number; year?: number; status?: string }) {
  return useQuery({
    queryKey: ["payroll", params],
    queryFn: () => payrollApi.list(params),
  });
}

export function useGeneratePayrollMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: payrollApi.generate,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useMarkPayslipPaidMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: payrollApi.markPaid,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll"] });
    },
  });
}

export function useEmployeesQuery(search?: string) {
  return useQuery({
    queryKey: ["employees", search ?? ""],
    queryFn: () => directoryApi.employees(search),
  });
}

export function useDepartmentsQuery() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: directoryApi.departments,
  });
}

export function useCreateEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      email: string;
      full_name: string;
      password?: string;
      role: UserRole;
      department?: string | null;
      manager?: string | null;
      base_salary: string;
    }) => directoryApi.createEmployee(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["departments"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.list,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
