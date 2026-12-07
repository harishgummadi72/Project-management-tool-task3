import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-slate-900/8 dark:border-white/10 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <BrandLogo />
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-xs">
            Collaborative project planning, spatial Kanban boards, and real-time team alignment built on PostgreSQL and Liquid Glass clarity.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            Product
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li><Link href="/features" className="hover:text-indigo-500 transition-colors">Features</Link></li>
            <li><Link href="/pricing" className="hover:text-indigo-500 transition-colors">Pricing</Link></li>
            <li><Link href="/faq" className="hover:text-indigo-500 transition-colors">FAQ</Link></li>
            <li><Link href="/dashboard" prefetch={false} className="hover:text-indigo-500 transition-colors">Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            Company
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li><Link href="/about" className="hover:text-indigo-500 transition-colors">About</Link></li>
            <li><Link href="/contact" className="hover:text-indigo-500 transition-colors">Contact</Link></li>
            <li><Link href="/signin" className="hover:text-indigo-500 transition-colors">Sign In</Link></li>
            <li><Link href="/signup" className="hover:text-indigo-500 transition-colors">Get Started</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            Legal
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li><Link href="/privacy" className="hover:text-indigo-500 transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-indigo-500 transition-colors">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-900/6 dark:border-white/8 py-5 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} ProjectFlow. Crafted for teams that ship together.
      </div>
    </footer>
  );
}
