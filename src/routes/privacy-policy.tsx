import { createFileRoute } from "@tanstack/react-router";

import { LandingPage } from "@/features/landing";

export const Route = createFileRoute("/privacy-policy")({
  component: LandingPage,
});
