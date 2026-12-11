import type { Metadata } from "next";
import { AmbientBackdrop } from "@/components/providers/AmbientBackdrop";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ProjectFlow — Spatial Collaborative Workspace",
    template: "%s | ProjectFlow",
  },
  description:
    "Plan projects, organize tasks, collaborate with your team, and turn ambitious ideas into real results.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col liquid-canvas selection:bg-violet-500/30 font-sans">
        <AppProviders>
          <AmbientBackdrop />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
