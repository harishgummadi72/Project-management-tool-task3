"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { io, type Socket } from "socket.io-client";
import { Toaster } from "sonner";

export type ThemeMode = "dark" | "light" | "system";

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: "dark" | "light";
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  resolvedTheme: "dark",
  setTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
});

export function useSocket() {
  return useContext(SocketContext);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "dark";
    const saved = window.localStorage.getItem("pf-theme") as ThemeMode | null;
    return saved ?? "dark";
  });

  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("dark");
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const applyTheme = (mode: ThemeMode) => {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const effective: "dark" | "light" =
        mode === "system" ? (prefersDark ? "dark" : "light") : mode;
      setResolvedTheme(effective);
      const root = document.documentElement;
      root.classList.toggle("dark", effective === "dark");
    };

    applyTheme(theme);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      if (theme === "system") applyTheme("system");
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [theme]);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("pf-theme", next);
    }
  };

  useEffect(() => {
    // Only connect Socket.IO if user has an active session (server authenticates via cookie)
    let active = true;
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || undefined;
    const s = io(socketUrl, {
      path: "/socket.io",
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1500,
    });

    s.on("connect", () => {
      if (active) setConnected(true);
    });
    s.on("disconnect", () => {
      if (active) setConnected(false);
    });
    s.on("connect_error", () => {
      // Expected on unauthenticated public pages
      if (active) setConnected(false);
    });

    setSocket(s);

    return () => {
      active = false;
      s.disconnect();
    };
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      <SocketContext.Provider value={{ socket, connected }}>
        <QueryClientProvider client={queryClient}>
          <MotionConfig reducedMotion="user">
            {children}
            <Toaster
              theme={resolvedTheme}
              position="bottom-right"
              richColors
              toastOptions={{
                className: "glass-modal border border-white/15 text-sm",
              }}
            />
          </MotionConfig>
        </QueryClientProvider>
      </SocketContext.Provider>
    </ThemeContext.Provider>
  );
}
