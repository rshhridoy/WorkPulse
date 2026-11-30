import React, { useState } from "react";
import { Search, Building2, UserPlus, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import {
  useCreateEmployeeMutation,
  useDepartmentsQuery,
  useEmployeesQuery,
} from "../hooks/useQueries";
import { useWebSocket } from "../hooks/useWebSocket";
import { TableSkeletonRows } from "../components/Skeletons";
import type { UserRole } from "../types";

export const DirectoryPage: React.FC = () => {
  const { user } = useAuth();
  const { pushLocalToast } = useWebSocket();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("EMPLOYEE");
  const [department, setDepartment] = useState("");
  const [manager, setManager] = useState("");
  const [baseSalary, setBaseSalary] = useState("7500.00");

  const { data: employees, isLoading } = useEmployeesQuery(search);
  const { data: departments } = useDepartmentsQuery();
  const createEmployee = useCreateEmployeeMutation();

  const managers = (employees ?? []).filter((e) => e.role === "ADMIN" || e.role === "MANAGER");

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createEmployee.mutateAsync({
        email,
        full_name: fullName,
        ...(password ? { password } : {}),
        role,
        department: department || null,
        manager: manager || null,
        base_salary: baseSalary,
      });
      setAddOpen(false);
      setFullName("");
      setEmail("");
      setPassword("");
      pushLocalToast({
        title: "Employee Added",
        message: `${fullName} has been onboarded to WorkPulse.`,
        variant: "success",
      });
    } catch (err: any) {
      pushLocalToast({
        title: "Onboarding Failed",
        message: err?.response?.data?.email?.[0] || "Check employee details and try again.",
        variant: "warning",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employee Directory</h1>
          <p className="mt-1 text-sm text-slate-500">
            Departments, reporting structure, and active workspace members.
          </p>
        </div>

        {user?.role === "ADMIN" && (
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <UserPlus className="h-4 w-4" />
            Add Employee
          </button>
        )}
      </div>

      {/* Department Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {(departments ?? []).map((dept) => (
          <div
            key={dept.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{dept.name}</p>
                <p className="text-xs text-slate-500">
                  Lead: {dept.head_name || "Unassigned"}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
              {dept.member_count}
            </span>
          </div>
        ))}
      </div>

      {/* Search & Employee Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, department..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3">Joined</th>
                {user?.role === "ADMIN" && <th className="px-4 py-3 text-right">Base Salary</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={6} cols={user?.role === "ADMIN" ? 6 : 5} />
              ) : employees && employees.length > 0 ? (
                employees.map((emp) => (
                  <tr key={emp.id} className="h-[56px] hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{emp.full_name}</p>
                      <p className="text-xs text-slate-500">{emp.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          emp.role === "ADMIN"
                            ? "bg-brand-50 text-brand-700"
                            : emp.role === "MANAGER"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {emp.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {emp.department_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {emp.manager_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {emp.joined_at}
                    </td>
                    {user?.role === "ADMIN" && (
                      <td className="px-4 py-3 text-right text-xs font-semibold text-slate-900 tabular-nums">
                        {emp.base_salary
                          ? `BDT ${Number(emp.base_salary).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}`
                          : "—"}
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={user?.role === "ADMIN" ? 6 : 5}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal (Admin) */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">Onboard New Employee</h2>
              <button
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddEmployee} className="space-y-4 px-6 py-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Initial Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="EMPLOYEE">Employee</option>
                    <option value="MANAGER">Manager</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Base Salary (BDT)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">None</option>
                    {(departments ?? []).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Manager</label>
                  <select
                    value={manager}
                    onChange={(e) => setManager(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">None</option>
                    {managers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEmployee.isPending}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {createEmployee.isPending ? "Saving..." : "Create Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
