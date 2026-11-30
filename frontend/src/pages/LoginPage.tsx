import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Activity, ArrowRight, ShieldCheck, Users, UserCheck } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { WORKPULSE_EASE } from "../components/MotionPrimitives";
import { ThemeToggle } from "../components/ThemeToggle";

const DEMO_ACCOUNTS = [
  {
    label: "Admin",
    email: "admin@workpulse.io",
    desc: "Full HR, Directory & Payroll Batch",
    icon: ShieldCheck,
  },
  {
    label: "Manager",
    email: "manager@workpulse.io",
    desc: "Team Attendance & Leave Approvals",
    icon: Users,
  },
  {
    label: "Employee",
    email: "employee@workpulse.io",
    desc: "Check-In, Leave Requests & Payslips",
    icon: UserCheck,
  },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [email, setEmail] = useState("admin@workpulse.io");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || "Invalid email or password. Try one of the demo accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="fixed right-5 top-5 z-20">
        <ThemeToggle className="h-10 w-10 rounded-full" />
      </div>
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: WORKPULSE_EASE }}
        className="w-full max-w-md"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 dark:bg-brand-600 text-white shadow-md">
            <Activity className="h-6 w-6 text-brand-500 dark:text-white" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Sign in to WorkPulse
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Role-Based HR, Attendance, Leave & Payroll Platform
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-brand-500 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Demo Role Switcher (password: password123)
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const active = email === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword("password123");
                    }}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                      active
                        ? "border-brand-500 bg-brand-50/50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-brand-600" : "text-slate-400"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        {acc.label}{" "}
                        <span className="font-normal text-slate-500">({acc.email})</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{acc.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
