import { batchUpdateStays } from "./stayBatch";
import * as reservationsRepo from "@/domains/reservations/repositories/reservations";

jest.mock("@/domains/reservations/repositories/reservations", () => ({
  updateReservationStay: jest.fn(),
}));

const { updateReservationStay } = reservationsRepo as unknown as {
  updateReservationStay: jest.Mock;
};

const baseItem = (overrides: Partial<Parameters<typeof batchUpdateStays>[0][number]> = {}) =>
  ({
    id: "res-1",
    stayStatus: "checked_in",
    actualCheckInAt: "2024-01-10T10:00:00Z",
    checkedInBy: "user-1",
    checkInNote: null,
    checkInSignatureStatus: "skipped",
    ...overrides,
  }) as Parameters<typeof batchUpdateStays>[0][number];

describe("batchUpdateStays", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns all updated records when every update succeeds", async () => {
    const updated1 = { id: "res-1", stay_status: "checked_in" } as any;
    const updated2 = { id: "res-2", stay_status: "checked_in" } as any;

    updateReservationStay
      .mockResolvedValueOnce(updated1)
      .mockResolvedValueOnce(updated2);

    const result = await batchUpdateStays([baseItem({ id: "res-1" }), baseItem({ id: "res-2" })]);

    expect(result).toEqual([updated1, updated2]);
    expect(updateReservationStay).toHaveBeenCalledTimes(2);
  });

  it("stops on first failure and throws aggregated error", async () => {
    const updated1 = { id: "res-1", stay_status: "checked_in" } as any;

    updateReservationStay
      .mockResolvedValueOnce(updated1)
      .mockRejectedValueOnce(new Error("Erro de conexão"));

    await expect(
      batchUpdateStays([baseItem({ id: "res-1" }), baseItem({ id: "res-2" })]),
    ).rejects.toThrow("1 reserva(s) atualizada(s). 1 falhou: Erro de conexão");

    expect(updateReservationStay).toHaveBeenCalledTimes(2);
  });

  it("returns empty array for empty input", async () => {
    const result = await batchUpdateStays([]);
    expect(result).toEqual([]);
    expect(updateReservationStay).not.toHaveBeenCalled();
  });

  it("skips null update results from the repository", async () => {
    updateReservationStay.mockResolvedValueOnce(null);

    const result = await batchUpdateStays([baseItem()]);
    expect(result).toEqual([]);
  });
});
