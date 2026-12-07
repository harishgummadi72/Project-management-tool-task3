import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { LandingExperience } from "@/components/marketing/LandingExperience";

export default async function HomePage() {
  const user = await getCurrentUser().catch(() => null);
  return <LandingExperience isAuthenticated={Boolean(user)} />;
}
