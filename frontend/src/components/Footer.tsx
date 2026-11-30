import React from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Github,
  Linkedin,
  Mail,
  Globe,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface FooterProps {
  isAuthenticated?: boolean;
}

const navLinks = [
  { label: "Dashboard", to: "/" },
  { label: "Attendance", to: "/attendance" },
  { label: "Leaves", to: "/leaves" },
  { label: "Payroll", to: "/payroll" },
  { label: "Directory", to: "/directory" },
];

const quickLinks = [
  { label: "Live Shift Check-In", to: "/attendance" },
  { label: "Leave Approvals", to: "/leaves" },
  { label: "PDF Payslips", to: "/payroll" },
  { label: "Org Directory", to: "/directory" },
];

const socialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/rshhridoy",
    icon: Github,
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com",
    icon: Linkedin,
  },
  {
    label: "Portfolio",
    href: "https://github.com/rshhridoy",
    icon: Globe,
  },
  {
    label: "Email",
    href: "mailto:hello@workpulse.io",
    icon: Mail,
  },
];

export const Footer: React.FC<FooterProps> = ({ isAuthenticated = true }) => {
  return (
    <footer className="relative mt-12 shrink-0 overflow-hidden border-t border-slate-200 bg-gradient-to-b from-white via-slate-50 to-brand-50/40 dark:from-[#152033] dark:via-[#0f172a] dark:to-[#131432]">
      {/* Subtle top border glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-24 w-3/4 max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/10 blur-3xl dark:bg-brand-500/20"
      />

      {/* Oversized background watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-2 z-0 flex select-none items-end justify-center overflow-hidden"
      >
        <span className="whitespace-nowrap bg-gradient-to-b from-slate-900/[0.06] via-brand-600/[0.06] to-transparent bg-clip-text text-[clamp(3.75rem,14.5vw,13rem)] font-black leading-[0.84] tracking-tighter text-transparent dark:from-brand-500/[0.18] dark:via-slate-100/[0.05] dark:to-transparent">
          WorkPulse
        </span>
      </div>

      {/* Foreground footer content */}
      <div className="relative z-10 mx-auto max-w-7xl px-6 pb-8 pt-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm dark:bg-brand-600">
                <Activity className="h-4 w-4 text-brand-500 dark:text-white" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-slate-900">
                  WorkPulse
                </span>
                <p className="text-[11px] font-medium text-slate-400">
                  HR, Leave &amp; Payroll Suite
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
              Modern role-based people operations with real-time shift tracking,
              atomic leave workflows, WebSocket alerts, and automated PDF payslips.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-medium text-slate-600 backdrop-blur-sm dark:bg-slate-100/70">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>RBAC Protected · Real-Time Sync</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5">
              {navLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    to={isAuthenticated ? item.to : "/login"}
                    className="text-sm text-slate-600 transition-colors hover:text-brand-600"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    to={isAuthenticated ? item.to : "/login"}
                    className="text-sm text-slate-600 transition-colors hover:text-brand-600"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect / Social Column */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Connect
            </h3>
            <p className="mt-4 text-sm text-slate-600">
              Follow project updates, source code, and releases.
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                const isExternal = social.href.startsWith("http");
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    aria-label={social.label}
                    title={social.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/80 text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/50 hover:bg-brand-50 hover:text-brand-600 dark:bg-slate-100/70"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p className="flex flex-wrap items-center justify-center gap-1 sm:justify-start">
            <span>&copy; 2026 WorkPulse. Built by</span>
            <a
              href="https://github.com/rshhridoy"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-1 font-semibold text-brand-600 transition-colors hover:text-brand-500"
            >
              <span className="relative">
                Rshhridoy
                <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-brand-500 transition-transform duration-200 group-hover:scale-x-100" />
              </span>
            </a>
          </p>

          <div className="flex items-center gap-4 text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              <span>Django · React · PostgreSQL</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
