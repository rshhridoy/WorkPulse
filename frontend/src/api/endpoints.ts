import { apiClient } from "./client";
import type {
  AttendanceLog,
  AttendanceSummaryResponse,
  AuthTokens,
  DashboardSummary,
  Department,
  LeaveBalance,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  NotificationListResponse,
  Payslip,
  User,
  UserRole,
} from "../types";

export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post<AuthTokens>("/auth/login/", { email, password });
    return data;
  },
  register: async (payload: {
    full_name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => {
    const { data } = await apiClient.post<AuthTokens>("/auth/register/", payload);
    return data;
  },
  me: async () => {
    const { data } = await apiClient.get<User>("/auth/me/");
    return data;
  },
  dashboard: async () => {
    const { data } = await apiClient.get<DashboardSummary>("/auth/dashboard/");
    return data;
  },
};

export const attendanceApi = {
  list: async (params?: { month?: number; year?: number; status?: string }) => {
    const { data } = await apiClient.get<AttendanceLog[]>("/attendance/", { params });
    return data;
  },
  summary: async (month: number, year: number, employeeId?: string) => {
    const { data } = await apiClient.get<AttendanceSummaryResponse>("/attendance/summary/", {
      params: { month, year, ...(employeeId ? { employee_id: employeeId } : {}) },
    });
    return data;
  },
  checkIn: async () => {
    const { data } = await apiClient.post<AttendanceLog>("/attendance/check-in/");
    return data;
  },
  checkOut: async () => {
    const { data } = await apiClient.post<AttendanceLog>("/attendance/check-out/");
    return data;
  },
};

export const leavesApi = {
  list: async (params?: { status?: string; scope?: string }) => {
    const { data } = await apiClient.get<LeaveRequest[]>("/leaves/", { params });
    return data;
  },
  balance: async (year?: number) => {
    const { data } = await apiClient.get<LeaveBalance>("/leaves/balances/", {
      params: year ? { year } : undefined,
    });
    return data;
  },
  create: async (payload: {
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    reason: string;
  }) => {
    const { data } = await apiClient.post<LeaveRequest>("/leaves/", payload);
    return data;
  },
  review: async (id: string, payload: { status: Extract<LeaveStatus, "APPROVED" | "REJECTED">; review_note?: string }) => {
    const { data } = await apiClient.patch<LeaveRequest>(`/leaves/${id}/review/`, payload);
    return data;
  },
};

export const payrollApi = {
  list: async (params?: { month?: number; year?: number; status?: string }) => {
    const { data } = await apiClient.get<Payslip[]>("/payroll/", { params });
    return data;
  },
  generate: async (payload: { month: number; year: number; allowance_rate?: string }) => {
    const { data } = await apiClient.post<{
      task_id: string;
      month: number;
      year: number;
      status: string;
      completed?: boolean;
      summary?: string | null;
      message: string;
    }>("/payroll/generate/", payload);
    return data;
  },
  markPaid: async (id: string) => {
    const { data } = await apiClient.patch<Payslip>(`/payroll/${id}/mark-paid/`);
    return data;
  },
  downloadPdf: async (id: string, filename: string) => {
    const response = await apiClient.get<Blob>(`/payroll/${id}/download/`, {
      responseType: "blob",
    });
    const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },
};

export const directoryApi = {
  employees: async (search?: string) => {
    const { data } = await apiClient.get<User[]>("/directory/employees/", {
      params: search ? { search } : undefined,
    });
    return data;
  },
  departments: async () => {
    const { data } = await apiClient.get<Department[]>("/directory/departments/");
    return data;
  },
  createEmployee: async (payload: {
    email: string;
    full_name: string;
    password?: string;
    role: UserRole;
    department?: string | null;
    manager?: string | null;
    base_salary: string;
  }) => {
    const { data } = await apiClient.post<User>("/directory/employees/", payload);
    return data;
  },
};

export const notificationsApi = {
  list: async () => {
    const { data } = await apiClient.get<NotificationListResponse>("/notifications/");
    return data;
  },
  markRead: async (id: string) => {
    const { data } = await apiClient.patch(`/notifications/${id}/read/`);
    return data;
  },
  markAllRead: async () => {
    const { data } = await apiClient.post("/notifications/mark-all-read/");
    return data;
  },
};
