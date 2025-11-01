import type { AuthError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type SignUpParams = {
  email: string;
  password: string;
  name: string;
};

type SignInParams = {
  email: string;
  password: string;
};

const authErrorMessages: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "Email rate limit exceeded": "Muitas tentativas. Aguarde alguns instantes e tente novamente.",
  "Email not confirmed": "Confirme seu e-mail antes de entrar.",
  "User already registered": "Este e-mail já está registrado."
};

const translateAuthError = (error: AuthError) =>
  authErrorMessages[error.message] ?? error.message ?? "Ocorreu um erro inesperado. Tente novamente.";

export const signUpWithEmail = async ({ email, password, name }: SignUpParams) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name
      },
      emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/login` : undefined
    }
  });

  if (error) {
    throw new Error(translateAuthError(error));
  }

  return data;
};

export const signInWithEmail = async ({ email, password }: SignInParams) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    throw new Error(translateAuthError(error));
  }

  if (!data.session) {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(translateAuthError(sessionError));
    }

    if (!sessionData.session) {
      throw new Error("Não foi possível validar a sessão. Verifique as credenciais ou confirme seu e-mail.");
    }

    return sessionData;
  }

  return data;
};

export const resetPasswordForEmail = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/reset-password` : undefined
  });

  if (error) {
    throw new Error(translateAuthError(error));
  }
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(translateAuthError(error));
  }
};
