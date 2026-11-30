export type UserRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: string | null;
  department_name: string | null;
  manager: string | null;
  manager_name: string | null;
  base_salary: string | null;
  joined_at: string;
  is_active: boolean;
}

export interface Department {
  id: string;
  name: string;
  head: string | null;
  head_name: string | null;
  member_count: number;
}

export interface AuthTokens {
  access: string;
  refresh: string;
  user: User;
}

export type AttendanceStatus = "PRESENT" | "LATE" | "HALF_DAY";
export type CalendarDayStatus = AttendanceStatus | "WEEKEND" | "ABSENT";

export interface AttendanceLog {
  id: string;
  employee: string;
  employee_name: string;
  employee_email: string;
  department_name: string | null;
  date: string;
  check_in: string;
  check_out: string | null;
  status: AttendanceStatus;
  total_minutes: number;
}

export interface AttendanceSummaryDay {
  date: string;
  day: number;
  weekday: number;
  is_weekend: boolean;
  status: CalendarDayStatus;
  check_in: string | null;
  check_out: string | null;
  total_minutes: number;
}

export interface AttendanceSummaryResponse {
  employee_id: string;
  employee_name: string;
  month: number;
  year: number;
  stats: {
    present_days: number;
    late_days: number;
    half_days: number;
    logged_days: number;
    total_minutes: number;
    total_hours: number;
    average_minutes: number;
  };
  today: AttendanceLog | null;
  days: AttendanceSummaryDay[];
}

export type LeaveType = "ANNUAL" | "SICK" | "CASUAL" | "UNPAID";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface LeaveBalance {
  id: string;
  employee: string;
  employee_name: string;
  year: number;
  annual_remaining: number;
  sick_remaining: number;
  casual_remaining: number;
}

export interface LeaveRequest {
  id: string;
  employee: string;
  employee_name: string;
  employee_email: string;
  department_name: string | null;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  review_note: string;
  created_at: string;
}

export type PayslipStatus = "DRAFT" | "GENERATED" | "PAID";

export interface Payslip {
  id: string;
  employee: string;
  employee_name: string;
  employee_email: string;
  department_name: string | null;
  month: number;
  year: number;
  base_salary: string;
  allowances: string;
  unpaid_leave_deduction: string;
  net_salary: string;
  pdf_file_path: string;
  status: PayslipStatus;
  generated_at: string | null;
}

export interface NotificationItem {
  id: string;
  recipient: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  unread_count: number;
  results: NotificationItem[];
}

export interface DashboardSummary {
  role: UserRole;
  kpis: {
    headcount: number;
    present_today: number;
    late_today: number;
    pending_leaves: number;
    monthly_payroll_total: number;
    annual_leave_remaining: number;
    sick_leave_remaining: number;
    casual_leave_remaining: number;
  };
  today_attendance: {
    id: string;
    check_in: string;
    check_out: string | null;
    status: AttendanceStatus;
    total_minutes: number;
  } | null;
  attendance_trend: Array<{
    date: string;
    label: string;
    present: number;
    late: number;
    half_day: number;
  }>;
}

export interface WebSocketEvent {
  type: string;
  id?: string;
  title?: string;
  message?: string;
  is_read?: boolean;
  created_at?: string;
  payload?: Record<string, unknown>;
}
