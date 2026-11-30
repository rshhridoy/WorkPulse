import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { tokenStorage } from "../api/client";
import { useAuth } from "./useAuth";
import type { WebSocketEvent } from "../types";

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  variant: "info" | "success" | "warning";
  durationMs: number;
}

interface WebSocketContextValue {
  isConnected: boolean;
  toasts: ToastMessage[];
  lastPayrollEvent: WebSocketEvent | null;
  dismissToast: (id: string) => void;
  pushLocalToast: (toast: Omit<ToastMessage, "id" | "durationMs"> & { durationMs?: number }) => void;
  clearLastPayrollEvent: () => void;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

function resolveWsUrl(token: string): string {
  const configured = import.meta.env.VITE_WS_URL as string | undefined;
  if (configured) {
    return `${configured.replace(/\/$/, "")}/ws/notifications/?token=${encodeURIComponent(token)}`;
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/notifications/?token=${encodeURIComponent(token)}`;
}

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastPayrollEvent, setLastPayrollEvent] = useState<WebSocketEvent | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushLocalToast = useCallback(
    (toast: Omit<ToastMessage, "id" | "durationMs"> & { durationMs?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = toast.durationMs ?? 5000;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id, durationMs }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    },
    []
  );

  const clearLastPayrollEvent = useCallback(() => setLastPayrollEvent(null), []);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      wsRef.current?.close();
      wsRef.current = null;
      setIsConnected(false);
      return;
    }

    let cancelled = false;

    const connect = () => {
      const token = tokenStorage.getAccess();
      if (!token || cancelled) return;

      const ws = new WebSocket(resolveWsUrl(token));
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setIsConnected(true);
        heartbeatTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          const data: WebSocketEvent = JSON.parse(event.data);
          if (data.type === "connection.established" || data.type === "pong") {
            return;
          }

          if (data.title && data.message) {
            const variant: ToastMessage["variant"] =
              data.type === "payroll.completed" ||
              data.type === "payslip.ready" ||
              data.payload?.status === "APPROVED"
                ? "success"
                : data.payload?.status === "REJECTED"
                ? "warning"
                : "info";

            pushLocalToast({
              title: data.title,
              message: data.message,
              variant,
            });
          }

          if (data.type === "payroll.completed") {
            setLastPayrollEvent(data);
            queryClient.invalidateQueries({ queryKey: ["payroll"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          } else if (data.type === "payslip.ready" || data.type === "payslip.paid") {
            queryClient.invalidateQueries({ queryKey: ["payroll"] });
          } else if (data.type?.startsWith("leave.")) {
            queryClient.invalidateQueries({ queryKey: ["leaves"] });
            queryClient.invalidateQueries({ queryKey: ["leave-balance"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          }

          queryClient.invalidateQueries({ queryKey: ["notifications"] });
        } catch {
          // Ignore non-JSON frames
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        if (heartbeatTimerRef.current) {
          window.clearInterval(heartbeatTimerRef.current);
        }
        if (!cancelled) {
          reconnectTimerRef.current = window.setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (heartbeatTimerRef.current) window.clearInterval(heartbeatTimerRef.current);
      wsRef.current?.close();
    };
  }, [isAuthenticated, user, pushLocalToast, queryClient]);

  return (
    <WebSocketContext.Provider
      value={{
        isConnected,
        toasts,
        lastPayrollEvent,
        dismissToast,
        pushLocalToast,
        clearLastPayrollEvent,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = (): WebSocketContextValue => {
  const ctx = useContext(WebSocketContext);
  if (!ctx) {
    throw new Error("useWebSocket must be used inside WebSocketProvider");
  }
  return ctx;
};
