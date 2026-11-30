import React, { useState } from "react";
import { Download, Play, CheckCircle2 } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useMarkPayslipPaidMutation, usePayrollQuery } from "../hooks/useQueries";
import { payrollApi } from "../api/endpoints";
import { useWebSocket } from "../hooks/useWebSocket";
import { PayrollBatchModal } from "../components/PayrollBatchModal";
import { TableSkeletonRows } from "../components/Skeletons";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const PayrollPage: React.FC = () => {
  const { user } = useAuth();
  const { pushLocalToast } = useWebSocket();
  const now = new Date();

  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [batchOpen, setBatchOpen] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data: payslips, isLoading } = usePayrollQuery({
    year: selectedYear,
    ...(selectedMonth ? { month: Number(selectedMonth) } : {}),
  });
  const markPaid = useMarkPayslipPaidMutation();

  const handleDownload = async (id: string, employeeName: string, year: number, month: number) => {
    setDownloadingId(id);
    try {
      await payrollApi.downloadPdf(
        id,
        `WorkPulse_Payslip_${year}_${String(month).padStart(2, "0")}_${employeeName.replace(/\s+/g, "_")}.pdf`
      );
    } catch {
      pushLocalToast({
        title: "Download Failed",
        message: "Unable to stream PDF payslip.",
        variant: "warning",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payroll & Payslips</h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.role === "ADMIN"
              ? "Run async Celery payroll batches, generate PDF payslips, and disburse salaries."
              : "Download your verified monthly PDF payslips securely."}
          </p>
        </div>

        {user?.role === "ADMIN" && (
          <button
            onClick={() => setBatchOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 dark:hover:bg-brand-500"
          >
            <Play className="h-4 w-4 text-brand-500 dark:text-white" />
            Run Monthly Payroll
          </button>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Months</option>
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-24 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 tabular-nums"
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {payslips?.length ?? 0} payslip{payslips?.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3 text-right">Base</th>
                <th className="px-4 py-3 text-right">Allowances</th>
                <th className="px-4 py-3 text-right">Deductions</th>
                <th className="px-4 py-3 text-right">Net Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={6} cols={8} />
              ) : payslips && payslips.length > 0 ? (
                payslips.map((ps) => (
                  <tr key={ps.id} className="h-[56px] hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{ps.employee_name}</p>
                      <p className="text-xs text-slate-500">{ps.department_name || "General"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {MONTHS[ps.month - 1]} {ps.year}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-600 tabular-nums">
                      BDT {Number(ps.base_salary).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-emerald-700 tabular-nums">
                      +BDT {Number(ps.allowances).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-rose-600 tabular-nums">
                      -BDT {Number(ps.unpaid_leave_deduction).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-slate-900 tabular-nums">
                      BDT {Number(ps.net_salary).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ps.status === "PAID"
                            ? "bg-emerald-50 text-emerald-700"
                            : ps.status === "GENERATED"
                            ? "bg-brand-50 text-brand-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {ps.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {user?.role === "ADMIN" && ps.status !== "PAID" && (
                          <button
                            onClick={() => markPaid.mutate(ps.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Pay
                          </button>
                        )}
                        <button
                          disabled={downloadingId === ps.id}
                          onClick={() => handleDownload(ps.id, ps.employee_name, ps.year, ps.month)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    No payslips generated for this period yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PayrollBatchModal
        open={batchOpen}
        defaultMonth={now.getMonth() + 1}
        defaultYear={now.getFullYear()}
        onClose={() => setBatchOpen(false)}
      />
    </div>
  );
};
