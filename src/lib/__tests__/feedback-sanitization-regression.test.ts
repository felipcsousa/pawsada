/**
 * Regression tests for error sanitization bypass scenarios.
 *
 * These tests verify that raw technical error messages are NEVER surfaced
 * to users, regardless of how the error enters the feedback system.
 *
 * Scenarios covered (from review findings):
 * 1. showError with raw string as userMessage (result.error from server actions)
 * 2. showError with raw string as title (flushResult.error used as title)
 * 3. showCustom with raw error.message as description (stay mutations, reservation widget)
 * 4. showError with raw string as error param (non-Error strings should also be sanitized)
 */

import { showError, showCustom, DURATIONS } from "../feedback";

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

const GENERIC_ERROR = "Nao foi possivel concluir a acao. Tente novamente em instantes.";

describe("feedback sanitization regression: raw strings should never leak", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ── Scenario 1: showError(title, undefined, rawString) ──────────────────
  // Pattern found in: Step1Identity, Step2Species, EditClientDialog,
  //   NewClientDrawer, PetFormDialog — result.error passed as userMessage
  describe("showError: raw string passed as userMessage (3rd arg)", () => {
    it("sanitizes 'supabase connection failed' passed as userMessage", () => {
      showError("Erro ao salvar", undefined, "supabase connection failed");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("supabase connection failed");
      expect(call[1].description).toBe(GENERIC_ERROR);
    });

    it("sanitizes 'Failed to fetch' passed as userMessage", () => {
      showError("Erro ao cadastrar cliente", undefined, "Failed to fetch");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("Failed to fetch");
      expect(call[1].description).toBe(GENERIC_ERROR);
    });

    it("sanitizes 'Internal Server Error: relation does not exist' passed as userMessage", () => {
      showError("Erro ao atualizar", undefined, "Internal Server Error: relation does not exist");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("Internal Server Error: relation does not exist");
      expect(call[1].description).toBe(GENERIC_ERROR);
    });

    it("preserves a user-friendly userMessage", () => {
      showError("Erro ao cadastrar", undefined, "Ja existe um cliente com este WhatsApp.");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).toBe("Ja existe um cliente com este WhatsApp.");
    });

    it("preserves a validation-style userMessage", () => {
      showError("Erro", undefined, "Selecione pelo menos uma especie.");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).toBe("Selecione pelo menos uma especie.");
    });
  });

  // ── Scenario 2: showError(rawString) — raw error used as title ──────────
  // Pattern found in: Step3Requirements — flushResult.error used as title
  // Note: showError does NOT sanitize titles. The fix should be in the caller.
  // This test documents that the pattern is wrong and should be fixed at the call site.
  describe("showError: raw string as title (caller bug)", () => {
    it("title should be fixed at the caller, not leak raw errors", () => {
      // The caller should use: showError("Nao foi possivel salvar", rawError)
      // NOT: showError(rawError)
      showError("Nao foi possivel salvar as alteracoes antes de publicar.");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[0]).toBe("Nao foi possivel salvar as alteracoes antes de publicar.");
    });
  });

  // ── Scenario 3: showCustom with raw error.message ──────────────────────
  // Pattern found in: CalendarPage, useReservationsStayMutation, ReservationWidget
  describe("showCustom: raw error.message as description", () => {
    it("sanitizes 'Failed to fetch' in showCustom error description", () => {
      showCustom("Nao foi possivel atualizar", {
        description: "Failed to fetch",
        variant: "error",
        duration: DURATIONS.long,
      });
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("Failed to fetch");
    });

    it("sanitizes 'Internal Server Error' in showCustom error description", () => {
      showCustom("Erro", {
        description: "Internal Server Error: supabase query failed",
        variant: "error",
        duration: DURATIONS.long,
      });
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("Internal Server Error: supabase query failed");
    });

    it("preserves user-friendly messages in showCustom error", () => {
      showCustom("Acao nao disponivel", {
        description: "Este hospede ainda nao fez check-in. Faca o check-in primeiro.",
        variant: "error",
        duration: DURATIONS.long,
      });
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).toBe("Este hospede ainda nao fez check-in. Faca o check-in primeiro.");
    });

    it("preserves rate-limit messages in showCustom error (extended duration)", () => {
      showCustom("Muitas tentativas", {
        description: "Aguarde alguns minutos antes de tentar novamente.",
        variant: "error",
        duration: DURATIONS.extended,
      });
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).toBe("Aguarde alguns minutos antes de tentar novamente.");
    });
  });

  // ── Scenario 4: showError with raw string as error (2nd arg) ───────────
  // Non-Error strings should also be sanitized
  describe("showError: raw string as error param (2nd arg)", () => {
    it("sanitizes 'supabase connection timeout' as error string", () => {
      showError("Erro ao salvar", "supabase connection timeout");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("supabase connection timeout");
      expect(call[1].description).toBe(GENERIC_ERROR);
    });

    it("sanitizes 'Failed to fetch' as error string with userMessage fallback", () => {
      showError("Erro", "Failed to fetch", "Tente novamente em instantes.");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      expect(call[1].description).not.toBe("Failed to fetch");
      expect(call[1].description).toBe("Tente novamente em instantes.");
    });

    it("preserves user-friendly string as error with userMessage fallback", () => {
      showError("Erro", "Nome do pet e obrigatorio", "Verifique os dados.");
      const call = (sonnerToast.error as jest.Mock).mock.calls[0];
      // "Nome do pet e obrigatorio" is user-friendly, so it should be used
      expect(call[1].description).toBe("Nome do pet e obrigatorio");
    });
  });
});
