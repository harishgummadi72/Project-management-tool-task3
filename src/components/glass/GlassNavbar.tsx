"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";
import { GlassButton } from "./GlassButton";
import { ThemeToggle } from "./ThemeToggle";

const navLinks = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function GlassNavbar({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2">
      <nav
        className={cn(
          "mx-auto max-w-7xl rounded-2xl px-4 sm:px-5 h-14 flex items-center justify-between transition-all duration-200",
          scrolled
            ? "glass-panel shadow-xl"
            : "bg-white/40 dark:bg-slate-950/35 backdrop-blur-xl border border-slate-900/8 dark:border-white/10"
        )}
      >
        <Link href="/" className="shrink-0">
          <BrandLogo />
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300"
                    : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/6"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle compact />
          {isAuthenticated ? (
            <Link href="/dashboard">
              <GlassButton size="sm">Open Dashboard</GlassButton>
            </Link>
          ) : (
            <>
              <Link href="/signin">
                <GlassButton variant="ghost" size="sm">
                  Sign in
                </GlassButton>
              </Link>
              <Link href="/signup">
                <GlassButton size="sm">Get Started</GlassButton>
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="w-9 h-9 rounded-xl glass-surface flex items-center justify-center text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="md:hidden mx-auto max-w-7xl mt-2 glass-modal rounded-2xl p-4 space-y-2"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/8"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-900/10 dark:border-white/10 flex gap-2">
              {isAuthenticated ? (
                <Link href="/dashboard" className="w-full" onClick={() => setMobileOpen(false)}>
                  <GlassButton className="w-full">Open Dashboard</GlassButton>
                </Link>
              ) : (
                <>
                  <Link href="/signin" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <GlassButton variant="secondary" className="w-full">
                      Sign in
                    </GlassButton>
                  </Link>
                  <Link href="/signup" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <GlassButton className="w-full">Get Started</GlassButton>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
