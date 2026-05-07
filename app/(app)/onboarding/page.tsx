'use client';

import { RequireAuth } from "@/components/auth/RequireAuth";
import Onboarding from "@/views/onboarding/Onboarding";

export default function OnboardingPage() {
  return (
    <RequireAuth>
      <Onboarding variant="page" />
    </RequireAuth>
  );
}
