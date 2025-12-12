'use client';

import { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

interface RequireAuthProps {
  children: ReactNode;
}

/**
 * Client-side auth fallback. Primary auth protection is now handled by middleware.
 * This component now only shows a loading state while the user session is being resolved.
 * If no user is found after loading, middleware will have already redirected.
 */
export const RequireAuth = ({ children }: RequireAuthProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  // Middleware handles the redirect, but if somehow we reach here without a user, show nothing.
  if (!user) {
    return null;
  }

  return <>{children}</>;
};
