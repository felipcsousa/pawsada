import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/domains/platform/auth";
import { showSuccess, showError } from "@/lib/feedback";
import { navigateToApp } from "@/lib/appDomain";

function clearOnboardingStorage() {
  if (typeof window === "undefined") return;
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.startsWith("onboarding-storage") || key.startsWith("onboarding-modal-dismissed"))) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key));
}

export function useLogout() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      clearOnboardingStorage();
      showSuccess("Logout realizado com sucesso");
      navigateToApp("/auth/login", { navigate: router.push, replace: true });
    } catch (error) {
      showError("Erro ao fazer logout", error, "Nao foi possivel sair. Tente novamente.");
    } finally {
      setIsLoggingOut(false);
    }
  }, [router]);

  return { handleLogout, isLoggingOut };
}
