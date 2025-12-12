import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/supabase/auth";
import { useToast } from "@/hooks/use-toast";
import { navigateToApp } from "@/lib/appDomain";

export function useLogout() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      toast({ title: "Logout realizado com sucesso" });
      navigateToApp("/auth/login", { navigate: router.push, replace: true });
    } catch (error) {
      toast({
        title: "Erro ao fazer logout",
        description: error instanceof Error ? error.message : "Não foi possível sair. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoggingOut(false);
    }
  }, [router, toast]);

  return { handleLogout, isLoggingOut };
}
