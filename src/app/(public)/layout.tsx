import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { GlassNavbar } from "@/components/glass/GlassNavbar";
import { PublicFooter } from "@/components/glass/PublicFooter";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser().catch(() => null);

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip">
      <GlassNavbar isAuthenticated={Boolean(user)} />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
