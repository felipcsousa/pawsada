import { assertValidStayTransition } from "../stayStatusMachine";

describe("stayStatusMachine", () => {
  describe("valid transitions", () => {
    it.each([
      { from: "not_arrived" as const, to: "checked_in" as const },
      { from: "not_arrived" as const, to: "no_show" as const },
      { from: "checked_in" as const, to: "checked_out" as const },
      { from: "no_show" as const, to: "not_arrived" as const },
    ])("allows $from → $to", ({ from, to }) => {
      expect(() => assertValidStayTransition(from, to)).not.toThrow();
    });
  });

  describe("invalid transitions", () => {
    it("throws with PT-BR labels so UI can match them", () => {
      expect(() => assertValidStayTransition("not_arrived", "checked_out")).toThrow(
        /Aguardando chegada.*Check-out realizado/,
      );
    });

    it("throws for checked_out → checked_in with PT-BR labels", () => {
      expect(() => assertValidStayTransition("checked_out", "checked_in")).toThrow(
        /Check-out realizado.*Hospedado/,
      );
    });

    it("throws for checked_in → no_show with PT-BR labels", () => {
      expect(() => assertValidStayTransition("checked_in", "no_show")).toThrow(
        /Hospedado.*Não compareceu/,
      );
    });

    it("throws for no_show → checked_in with PT-BR labels", () => {
      expect(() => assertValidStayTransition("no_show", "checked_in")).toThrow(
        /Não compareceu.*Hospedado/,
      );
    });

    it("includes 'Transição inválida' prefix for UI detection", () => {
      expect(() => assertValidStayTransition("checked_out", "not_arrived")).toThrow(
        /Transição inválida/,
      );
    });
  });
});
