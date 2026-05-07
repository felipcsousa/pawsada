import { showSuccess, showQuickSuccess, showError, showWarning, showInfo, showCustom, showLoading, dismissToast, DURATIONS } from "../feedback";

// Mock sonner
jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
    info: jest.fn(),
    loading: jest.fn(() => "mock-toast-id"),
    dismiss: jest.fn(),
  },
}));

import { toast as sonnerToast } from "sonner";

describe("feedback helpers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("showSuccess", () => {
    it("calls sonner.success with default duration", () => {
      showSuccess("Reserva criada com sucesso", "A reserva foi criada e esta confirmada.");
      expect(sonnerToast.success).toHaveBeenCalledWith("Reserva criada com sucesso", {
        description: "A reserva foi criada e esta confirmada.",
        duration: DURATIONS.default,
      });
    });

    it("works without description", () => {
      showSuccess("Ala salva com sucesso");
      expect(sonnerToast.success).toHaveBeenCalledWith("Ala salva com sucesso", {
        description: undefined,
        duration: DURATIONS.default,
      });
    });
  });

  describe("showQuickSuccess", () => {
    it("uses quick duration", () => {
      showQuickSuccess("Ala removida");
      expect(sonnerToast.success).toHaveBeenCalledWith("Ala removida", {
        duration: DURATIONS.quick,
      });
    });
  });

  describe("showError", () => {
    it("surfaces readable Error messages", () => {
      showError("Nao foi possivel atualizar", new Error("Selecione pelo menos uma especie."));
      expect(sonnerToast.error).toHaveBeenCalledWith("Nao foi possivel atualizar", {
        description: "Selecione pelo menos uma especie.",
        duration: DURATIONS.long,
      });
    });

    it("hides raw technical errors and uses generic fallback", () => {
      showError("Erro ao salvar", new Error("Internal Server Error: supabase connection failed"));
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro ao salvar", {
        description: "Nao foi possivel concluir a acao. Tente novamente em instantes.",
        duration: DURATIONS.long,
      });
    });

    it("hides network-style errors", () => {
      showError("Erro", new Error("Failed to fetch"));
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro", {
        description: expect.any(String),
        duration: DURATIONS.long,
      });
      // Should NOT be the raw message
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("Failed to fetch");
    });

    it("hides null/undefined errors", () => {
      showError("Erro", new Error("Cannot read properties of null"));
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).toBe("Nao foi possivel concluir a acao. Tente novamente em instantes.");
    });

    it("uses userMessage as fallback when provided", () => {
      showError("Erro ao salvar", new Error("Internal Server Error"), "Verifique os dados e tente novamente.");
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro ao salvar", {
        description: "Verifique os dados e tente novamente.",
        duration: DURATIONS.long,
      });
    });

    it("sanitizes non-Error string values without Portuguese domain vocabulary", () => {
      showError("Erro", "some string");
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro", {
        description: "Nao foi possivel concluir a acao. Tente novamente em instantes.",
        duration: DURATIONS.long,
      });
    });

    it("preserves non-Error string values that match Portuguese domain vocabulary", () => {
      showError("Erro", "A data de check-in e obrigatoria.");
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro", {
        description: "A data de check-in e obrigatoria.",
        duration: DURATIONS.long,
      });
    });

    it("sanitizes non-Error technical strings", () => {
      showError("Erro", "supabase connection timeout");
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro", {
        description: "Nao foi possivel concluir a acao. Tente novamente em instantes.",
        duration: DURATIONS.long,
      });
    });

    it("works without error value, using userMessage", () => {
      showError("Nao foi possivel entrar", undefined, "Tente novamente em instantes.");
      expect(sonnerToast.error).toHaveBeenCalledWith("Nao foi possivel entrar", {
        description: "Tente novamente em instantes.",
        duration: DURATIONS.long,
      });
    });

    it("works with no error and no userMessage", () => {
      showError("Erro generico");
      expect(sonnerToast.error).toHaveBeenCalledWith("Erro generico", {
        description: undefined,
        duration: DURATIONS.long,
      });
    });
  });

  describe("showWarning", () => {
    it("uses long duration", () => {
      showWarning("Portes selecionados foram removidos.");
      expect(sonnerToast.warning).toHaveBeenCalledWith("Portes selecionados foram removidos.", {
        description: undefined,
        duration: DURATIONS.long,
      });
    });
  });

  describe("showInfo", () => {
    it("uses default duration", () => {
      showInfo("Enviando imagem...", "Aguarde um momento.");
      expect(sonnerToast.info).toHaveBeenCalledWith("Enviando imagem...", {
        description: "Aguarde um momento.",
        duration: DURATIONS.default,
      });
    });
  });

  describe("showCustom", () => {
    it("uses extended duration for rate-limit errors", () => {
      showCustom("Muitas tentativas", {
        description: "Aguarde alguns minutos antes de tentar novamente.",
        variant: "error",
        duration: DURATIONS.extended,
      });
      expect(sonnerToast.error).toHaveBeenCalledWith("Muitas tentativas", {
        description: "Aguarde alguns minutos antes de tentar novamente.",
        duration: DURATIONS.extended,
      });
    });
  });

  describe("sanitizeError edge cases", () => {
    it.each([
      ["fetch failed", true],
      ["NetworkError when attempting to fetch resource", true],
      ["undefined is not a function", true],
      ["null pointer", true],
      ["JSON parse error", true],
      ["Cannot read properties of undefined", true],
      ["Internal Server Error", true],
      ["supabase connection error", true],
      ["prisma query failed", true],
      ["database timeout", true],
      ["ECONNREFUSED", true],
      ["401 Unauthorized", true],
      ["403 Forbidden", true],
      ["500 error", true],
      ["Selecione pelo menos uma especie.", false],
      ["O limite por reserva nao pode ser maior que a capacidade total.", false],
      ["Esse endereco ja esta em uso.", false],
    ])("message '%s' isTechnical=%s", (message, shouldSanitize) => {
      showError("Title", new Error(message));
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      if (shouldSanitize) {
        expect(call[1].description).toBe("Nao foi possivel concluir a acao. Tente novamente em instantes.");
      } else {
        expect(call[1].description).toBe(message);
      }
    });
  });

  describe("case-insensitive sanitization", () => {
    it.each([
      ["Network Error", true],
      ["NETWORK ERROR", true],
      ["Fetch Failed", true],
      ["Timeout", true],
      ["Database Connection Lost", true],
      ["Supabase Auth Error", true],
      ["Prisma Query Timeout", true],
      ["Json Parse Failure", true],
      ["Failed To Fetch", true],
    ])("message '%s' isTechnical=%s (case-insensitive)", (message, shouldSanitize) => {
      showError("Title", new Error(message));
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      if (shouldSanitize) {
        expect(call[1].description).toBe("Nao foi possivel concluir a acao. Tente novamente em instantes.");
      } else {
        expect(call[1].description).toBe(message);
      }
    });
  });

  describe("showLoading", () => {
    it("shows a loading toast and returns a toast ID", () => {
      const id = showLoading("Salvando alteracoes...");
      expect(sonnerToast.loading).toHaveBeenCalledWith("Salvando alteracoes...", {
        description: undefined,
        duration: Infinity,
      });
      expect(id).toBe("mock-toast-id");
    });

    it("passes description when provided", () => {
      showLoading("Enviando foto", "Isso pode levar alguns segundos.");
      expect(sonnerToast.loading).toHaveBeenCalledWith("Enviando foto", {
        description: "Isso pode levar alguns segundos.",
        duration: Infinity,
      });
    });
  });

  describe("dismissToast", () => {
    it("dismisses a specific toast by ID", () => {
      dismissToast("toast-123");
      expect(sonnerToast.dismiss).toHaveBeenCalledWith("toast-123");
    });
  });

  describe("loading lifecycle", () => {
    it("show loading then dismiss then show success", () => {
      const id = showLoading("Salvando...");
      dismissToast(id);
      showSuccess("Alteracoes salvas");
      expect(sonnerToast.loading).toHaveBeenCalled();
      expect(sonnerToast.dismiss).toHaveBeenCalledWith("mock-toast-id");
      expect(sonnerToast.success).toHaveBeenCalled();
    });
  });

  describe("allowlist-based sanitization (default-safe)", () => {
    it.each([
      // Unfamiliar technical strings NOT in the old blacklist — must be sanitized
      ["relation 'public.wings' does not exist"],
      ["JWT expired"],
      ["pgbouncer pool exhausted"],
      ["connection refused at 127.0.0.1:5432"],
      ["stack overflow at line 42"],
      ["TypeError: x is not iterable"],
      ["WebSocket connection to 'wss://example.com' failed"],
      ["GraphQL query error: unknown field"],
      ["redis://default:secret@host:6379"],
      ["unexpected token < in JSON at position 0"],
      ["ENOENT: no such file or directory"],
      ["EPERM: operation not permitted"],
      ["ERR_CONNECTION_REFUSED"],
      ["java.lang.NullPointerException"],
      ["panic: runtime error: index out of range"],
      ["An unexpected error occurred while processing your request."],
      // Intentionally safe domain messages — must pass through
      ["Selecione pelo menos uma especie para esta ala."],
      ["O limite por reserva nao pode ser maior que a capacidade total."],
      ["Esse endereco ja esta em uso."],
      ["O pet foi adicionado com sucesso."],
      ["A data de check-out deve ser posterior a data de check-in."],
      ["Nenhuma ala configurada. Crie uma ala para comecar."],
    ])("message '%s' isSanitized=%s", (message) => {
      showError("Title", new Error(message));
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      const description = call[1].description;

      // Check whether this looks like a safe domain message (contains Portuguese
      // content and no technical indicators). The function should be allowlist-based,
      // so unfamiliar messages default to the generic fallback.
      const isSafeDomainMessage =
        /(?:selecione|limite|endereco|pet|data|ala|reserva|check-in|check-out|configur|nenhuma|nao pode|sucesso|tutor|diaria|vaga)/i.test(message) &&
        !/(?:fetch|network|error|exception|stack|token|jwt|redis|grpc|http|ws:|pgbouncer|enoent|eperm|econnrefused|supabase|prisma|database|timeout|null|undefined|json|cannot read|internal server|401|403|500)/i.test(message);

      if (isSafeDomainMessage) {
        expect(description).toBe(message);
      } else {
        expect(description).toBe("Nao foi possivel concluir a acao. Tente novamente em instantes.");
      }
    });
  });

  describe("CEP validation messages survive sanitization", () => {
    it.each([
      ["CEP deve ter 8 dígitos"],
      ["CEP não encontrado"],
      ["Erro ao buscar CEP"],
    ])("preserves CEP message: '%s'", (message) => {
      showError("Erro ao buscar CEP", new Error(message));
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).toBe(message);
    });
  });

  describe("showError title sanitization", () => {
    it("replaces technical title with generic fallback", () => {
      showError("TypeError: Cannot read properties of undefined (reading 'map')");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[0]).toBe("Nao foi possivel concluir a acao.");
    });

    it("preserves clearly user-facing domain titles", () => {
      showError("Nao foi possivel criar a reserva");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[0]).toBe("Nao foi possivel criar a reserva");
    });
  });
});
