import type { Metadata } from "next";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ProjectFlow — Make great work happen together",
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
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col ambient-canvas selection:bg-indigo-500/30 font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
