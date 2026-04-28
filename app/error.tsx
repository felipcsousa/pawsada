"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { Analytics } from "@/domains/platform/analytics";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    if (process.env.NODE_ENV !== "production") {
      console.error("Application error:", error);
    }
    Analytics.error("application_error", {
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8 text-red-600" />
        </div>
        
        <h1 className="text-2xl font-bold text-ink-900 mb-4">
          Algo deu errado
        </h1>
        
        <p className="text-ink-600 mb-8">
          Ocorreu um erro inesperado. Tente recarregar a página ou volte para o início.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={reset} variant="default">
            Tentar novamente
          </Button>
          <Button onClick={() => window.location.href = "/"} variant="outline">
            Voltar ao início
          </Button>
        </div>
        
        {error.digest && (
          <p className="mt-8 text-xs text-ink-400 font-mono">
            Error ID: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}