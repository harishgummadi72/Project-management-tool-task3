"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/glass/BrandLogo";
import { ThemeToggle } from "@/components/glass/ThemeToggle";
import { LiquidGlassButton } from "./LiquidGlassButton";

const navLinks = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function LiquidGlassNavigation({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3.5 pb-2">
      <nav
        className={cn(
          "mx-auto max-w-6xl rounded-full px-4 sm:px-5 h-14 flex items-center justify-between transition-all duration-300",
          scrolled
            ? "liquid-chrome liquid-rim shadow-[0_20px_50px_-14px_rgba(0,0,0,0.5)]"
            : "liquid-surface liquid-rim"
        )}
      >
        <Link href="/" className="shrink-0 pl-1">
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
                  "relative px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors",
                  active
                    ? "text-slate-900 dark:text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="public-nav-pill"
                    className="absolute inset-0 rounded-full bg-white/15 dark:bg-white/10 border border-white/15 -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-2">
          <ThemeToggle compact />
          {isAuthenticated ? (
            <Link href="/dashboard">
              <LiquidGlassButton size="sm" className="rounded-full px-4">
                Open Workspace
              </LiquidGlassButton>
            </Link>
          ) : (
            <>
              <Link href="/signin">
                <LiquidGlassButton variant="ghost" size="sm" className="rounded-full">
                  Sign in
                </LiquidGlassButton>
              </Link>
              <Link href="/signup">
                <LiquidGlassButton size="sm" className="rounded-full px-4">
                  Get Started
                </LiquidGlassButton>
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
            className="w-9 h-9 rounded-full liquid-surface flex items-center justify-center text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
            className="md:hidden mx-auto max-w-6xl mt-2.5 liquid-overlay liquid-rim rounded-3xl p-4 space-y-2"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-white/10 flex gap-2">
              {isAuthenticated ? (
                <Link href="/dashboard" className="w-full" onClick={() => setMobileOpen(false)}>
                  <LiquidGlassButton className="w-full">Open Workspace</LiquidGlassButton>
                </Link>
              ) : (
                <>
                  <Link href="/signin" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <LiquidGlassButton variant="secondary" className="w-full">
                      Sign in
                    </LiquidGlassButton>
                  </Link>
                  <Link href="/signup" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <LiquidGlassButton className="w-full">Get Started</LiquidGlassButton>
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
