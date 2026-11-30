import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { ThemeToggle } from "./ThemeToggle";
import { ToastContainer } from "./ToastContainer";
import { Footer } from "./Footer";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "../hooks/useQueries";

export const Layout: React.FC = () => {
  const [notifOpen, setNotifOpen] = useState(false);
  const { data: notifData } = useNotificationsQuery();
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  const unreadCount = notifData?.unread_count ?? 0;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
          <p className="text-sm font-medium text-slate-500">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <div className="relative">
              <button
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl shadow-black/15 z-40">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-sm font-semibold text-slate-900">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllRead.mutate()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifData?.results.length ? (
                      notifData.results.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => !item.is_read && markRead.mutate(item.id)}
                          className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                            item.is_read ? "opacity-70" : "bg-brand-50/30"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {item.title}
                            </span>
                            {!item.is_read && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600">{item.message}</p>
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-8 text-center text-xs text-slate-400">
                        You're all caught up.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col">
            <div className="mx-auto w-full max-w-7xl flex-1 px-6 pt-6">
              <Outlet />
            </div>
            <Footer isAuthenticated />
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};
