import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  CreditCard,
  Users,
  LogOut,
  Activity,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useWebSocket } from "../hooks/useWebSocket";
import { WORKPULSE_EASE } from "./MotionPrimitives";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/attendance", label: "Attendance", icon: Clock },
  { to: "/leaves", label: "Leaves", icon: CalendarDays },
  { to: "/payroll", label: "Payroll", icon: CreditCard },
  { to: "/directory", label: "Directory", icon: Users },
];

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { isConnected } = useWebSocket();
  const location = useLocation();
  const reduced = useReducedMotion();

  const roleBadgeClass =
    user?.role === "ADMIN"
      ? "bg-brand-50 text-brand-700 border-brand-200"
      : user?.role === "MANAGER"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 dark:bg-brand-600 text-white shadow-sm">
          <Activity className="h-4 w-4 text-brand-500 dark:text-white" />
        </div>
        <div>
          <span className="text-base font-bold tracking-tight text-slate-900">WorkPulse</span>
          <p className="text-[11px] font-medium text-slate-400">HR & Payroll Suite</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.to);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? "text-brand-700" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeNav"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.22, ease: WORKPULSE_EASE }
                  }
                  className="absolute inset-0 rounded-lg bg-brand-50/90 ring-1 ring-inset ring-brand-100"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 ${
                  isActive ? "text-brand-600" : "text-slate-400"
                }`}
              />
              <span className="relative z-10">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 font-medium text-slate-600">
            {isConnected ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                Live Sync
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-slate-400" />
                Reconnecting
              </>
            )}
          </span>
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isConnected ? "bg-emerald-500" : "bg-amber-400"
            }`}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user?.full_name}
            </p>
            <span
              className={`mt-1 inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${roleBadgeClass}`}
            >
              {user?.role}
            </span>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
