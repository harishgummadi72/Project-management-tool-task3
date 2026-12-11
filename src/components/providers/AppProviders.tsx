"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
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
  theme: "light",
  resolvedTheme: "light",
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

let activeSocket: Socket | null = null;
const socketSubscribers = new Set<() => void>();

function subscribeToSocket(listener: () => void) {
  socketSubscribers.add(listener);
  return () => socketSubscribers.delete(listener);
}

function getSocketSnapshot() {
  return activeSocket;
}

function getServerSocketSnapshot() {
  return null;
}

function publishSocket(socket: Socket | null) {
  activeSocket = socket;
  socketSubscribers.forEach((listener) => listener());
}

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

  const [theme, setThemeState] = useState<ThemeMode>("light");

  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("light");
  const socket = useSyncExternalStore(
    subscribeToSocket,
    getSocketSnapshot,
    getServerSocketSnapshot
  );
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("pf-theme");
    if (saved === "dark" || saved === "light" || saved === "system") {
      // Read browser-only preference after hydration to keep server and first client render identical.
      window.setTimeout(() => setThemeState(saved), 0);
    }
  }, []);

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

    publishSocket(s);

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

    return () => {
      active = false;
      if (activeSocket === s) publishSocket(null);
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
