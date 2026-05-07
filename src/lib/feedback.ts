/**
 * Shared toast feedback layer.
 *
 * All feature code should use these helpers instead of importing
 * `sonner` or `@/hooks/use-toast` directly.
 *
 * Guarantees consistent durations, variants and content-guideline tone.
 * Error toasts never surface raw technical messages.
 */

import { toast as sonnerToast } from "sonner";

// ── Duration presets (ms) ──────────────────────────────────────────────────

const DURATIONS = {
  /** Brief confirmations ("Ala removida") */
  quick: 2500,
  /** Standard feedback ("Reserva criada com sucesso") */
  default: 4000,
  /** Longer messages that need reading time */
  long: 6000,
  /** Rate-limit / important warnings */
  extended: 8000,
} as const;

// ── Generic fallback for unexpected errors ─────────────────────────────────

const GENERIC_ERROR = "Nao foi possivel concluir a acao. Tente novamente em instantes.";
const GENERIC_TITLE = "Nao foi possivel concluir a acao.";

/**
 * Check whether a message string looks like an intentionally safe,
 * user-facing domain message (allowlist approach).
 *
 * We only pass through messages that:
 *  1. Contain Portuguese domain vocabulary (pet, ala, reserva, etc.)
 *  2. Do NOT contain any technical indicator patterns
 *
 * Everything else defaults to the generic fallback.
 */
function normalizeDiacritics(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function looksLikeDomainMessage(msg: string): boolean {
  if (msg.length === 0 || msg.length >= 200) return false;

  // Technical indicators — immediate rejection (checked on original text)
  const TECHNICAL_PATTERNS = [
    /fetch/i, /network/i, /undefined/i, /null/i, /json/i,
    /cannot read/i, /internal server/i, /supabase/i, /prisma/i,
    /database/i, /timeout/i, /econnrefused/i, /enoent/i, /eperm/i,
    /\b4\d{2}\b/, /\b5\d{2}\b/,
    /jwt/i, /redis/i, /grpc/i, /http/i, /websocket/i,
    /stack/i, /exception/i, /panic/i, /runtime/i,
    /typeerror/i, /referenceerror/i, /syntaxerror/i, /rangeerror/i,
    /connection/i, /socket/i, /token/i,
    /pgbouncer/i, /graphql/i, /pool/i,
    /error/i, /failed/i, /unexpected/i,
    /relation '/i,
  ];

  for (const pattern of TECHNICAL_PATTERNS) {
    if (pattern.test(msg)) return false;
  }

  // Normalize diacritics so accented Portuguese matches unaccented patterns
  const normalized = normalizeDiacritics(msg).toLowerCase();

  const DOMAIN_WORDS = [
    /selecione/i, /limite/i, /endereco/i, /\bpet\b/i, /data/i,
    /ala/i, /reserva/i, /check-?in/i, /check-?out/i, /configur/i,
    /nenhuma/i, /nao pode/i, /sucesso/i, /tutor/i, /diaria/i,
    /vaga/i, /obrigatori/i, /invalid/i, /preench/i, /exced/i,
    /disponivel/i, /capacidade/i, /hosped/i, /porte/i, /especie/i,
    /tente/i, /novamente/i, /verifique/i, /aguarde/i, /minutos/i,
    /instantes/i, /salvar/i, /criar/i, /atualizar/i, /remover/i,
    /dados/i, /foto/i, /imagem/i, /senha/i, /login/i, /entrar/i,
    /cadastrar/i, /excluir/i, /cancelar/i, /confirmar/i, /editar/i,
    /cliente/i, /whatsapp/i, /existe/i, /\bja\b/i, /hospede/i,
    /\bnao\b/i, /primeiro/i, /antes/i,
    /\bcep\b/i, /digitos/i, /encontrado/i, /buscar/i,
  ];

  return DOMAIN_WORDS.some((word) => word.test(normalized));
}

/**
 * Sanitise an unknown error into a user-facing message.
 * Uses an allowlist approach: only clearly safe domain messages
 * pass through; everything else gets the generic fallback.
 *
 * Follows content guidelines: Professional, Welcoming, Direct.
 * Never leaks stack traces, internal codes, or raw technical text.
 */
function sanitizeError(error: unknown, fallback?: string): string {
  if (error instanceof Error) {
    if (looksLikeDomainMessage(error.message)) {
      return error.message;
    }
  }

  if (typeof error === "string") {
    if (looksLikeDomainMessage(error)) {
      return error;
    }
  }

  return fallback ?? GENERIC_ERROR;
}

/**
 * Sanitise an error toast title.
 * Titles are always developer-written, so we only reject them if they
 * contain strong technical indicators (Error types, stack traces, URLs,
 * connection strings). Generic Portuguese text like "Erro ao salvar" is fine.
 */
function sanitizeTitle(title: string): string {
  if (title.length === 0 || title.length >= 200) return GENERIC_TITLE;

  const STRONG_TECHNICAL = [
    /^(TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError):/i,
    /Cannot read propert/i,
    /at\s+\w+\s+\(.*:\d+:\d+\)/,       // stack frame "at fn (file:line:col)"
    /\bhttps?:\/\//i,
    /relation '/i,
    /ENOENT|EPERM|ECONNREFUSED/i,
    /pgbouncer|redis|graphql|supabase|prisma/i,
    /stack overflow/i,
    /panic:/i,
    /java\.\w+\.\w+Exception/i,
  ];

  for (const pattern of STRONG_TECHNICAL) {
    if (pattern.test(title)) return GENERIC_TITLE;
  }

  return title;
}

// ── Public API ─────────────────────────────────────────────────────────────

/** Show a success toast (default duration). */
export function showSuccess(title: string, description?: string) {
  sonnerToast.success(title, {
    description,
    duration: DURATIONS.default,
  });
}

/** Show a quick success toast (shorter duration for lightweight feedback). */
export function showQuickSuccess(title: string) {
  sonnerToast.success(title, {
    duration: DURATIONS.quick,
  });
}

/**
 * Show an error toast.
 * Automatically sanitises all error content.
 * `error` is the raw caught value – it will NOT be shown raw to users.
 * `userMessage` overrides the fallback; use it for domain-specific messages
 * like "Selecione pelo menos uma especie para esta ala."
 * The userMessage is also sanitised to prevent accidental leaks of raw
 * technical strings (e.g. when result.error from a server action is passed).
 */
export function showError(title: string, error?: unknown, userMessage?: string) {
  const safeTitle = sanitizeTitle(title);
  const description = error !== undefined
    ? sanitizeError(error, userMessage)
    : userMessage !== undefined
      ? sanitizeError(userMessage)
      : undefined;

  sonnerToast.error(safeTitle, {
    description,
    duration: DURATIONS.long,
  });
}

/**
 * Show a warning toast.
 * Use for non-blocking issues the user should know about.
 */
export function showWarning(title: string, description?: string) {
  sonnerToast.warning(title, {
    description,
    duration: DURATIONS.long,
  });
}

/**
 * Show an informational / loading toast.
 * Use for transient status like "Enviando imagem...".
 */
export function showInfo(title: string, description?: string) {
  sonnerToast.info(title, {
    description,
    duration: DURATIONS.default,
  });
}

/**
 * Show a loading toast that persists until explicitly dismissed.
 * Returns the toast ID for use with `dismissToast` or sonner's `toast.success(id)`.
 *
 * Typical usage:
 * ```ts
 * const id = showLoading("Salvando alteracoes...");
 * try {
 *   await save(data);
 *   dismissToast(id);
 *   showSuccess("Alteracoes salvas com sucesso.");
 * } catch (e) {
 *   dismissToast(id);
 *   showError("Nao foi possivel salvar.", e);
 * }
 * ```
 */
export function showLoading(title: string, description?: string): string | number {
  return sonnerToast.loading(title, {
    description,
    duration: Infinity,
  });
}

/**
 * Dismiss a specific toast (typically from `showLoading`).
 */
export function dismissToast(id: string | number) {
  sonnerToast.dismiss(id);
}

/**
 * Show a toast with custom duration for special cases
 * (e.g. rate-limit errors that need more reading time).
 * When variant is "error", the description is sanitised to prevent
 * raw technical strings from leaking to users.
 */
export function showCustom(
  title: string,
  options: {
    description?: string;
    variant?: "success" | "error" | "warning" | "info";
    duration?: number;
  },
) {
  const { variant = "info", duration = DURATIONS.default, description } = options;
  const fn = variant === "success"
    ? sonnerToast.success
    : variant === "error"
      ? sonnerToast.error
      : variant === "warning"
        ? sonnerToast.warning
        : sonnerToast.info;

  const safeDescription = variant === "error" && description !== undefined
    ? sanitizeError(description)
    : description;

  fn(title, { description: safeDescription, duration });
}

// Re-export durations for consumers that need them (e.g. rate-limit)
export { DURATIONS };
