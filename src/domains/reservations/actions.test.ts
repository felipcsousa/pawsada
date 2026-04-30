import {
  updateReservationStatusAction,
  updateReservationStayAction,
} from "@/domains/reservations/actions";
import { requireAuth } from "@/lib/actions/commonActionUtils";
import { updateReservationStatus, updateReservationStay } from "@/domains/reservations/repositories/reservations";

jest.mock("@/lib/actions/commonActionUtils", () => ({
  requireAuth: jest.fn(),
}));

jest.mock("@/domains/reservations/repositories/reservations", () => ({
  updateReservationStatus: jest.fn(),
  updateReservationStay: jest.fn(),
}));

function makeServerClient(options?: { reservationExists?: boolean; ownedHotel?: boolean }) {
  const reservationExists = options?.reservationExists ?? true;
  const ownedHotel = options?.ownedHotel ?? true;

  const hotelReservationsMaybeSingle = jest.fn().mockResolvedValue({
    data: reservationExists ? { id: "res-1", hotel_id: "hotel-1" } : null,
    error: null,
  });
  const hotelsMaybeSingle = jest.fn().mockResolvedValue({
    data: ownedHotel ? { id: "hotel-1" } : null,
    error: null,
  });

  const hotelReservationsQuery = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: hotelReservationsMaybeSingle,
  };

  const hotelsQuery = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: hotelsMaybeSingle,
  };

  const from = jest.fn((table: string) => {
    if (table === "hotel_reservations") return hotelReservationsQuery;
    if (table === "hotels") return hotelsQuery;
    throw new Error(`Tabela inesperada no teste: ${table}`);
  });

  return { from };
}

describe("domain reservations server actions", () => {
  const mockUser = {
    id: "user-1",
    email: "owner@hotel.test",
    user_metadata: { full_name: "Owner User" },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("derives actor server-side and forwards serverClient on status mutation", async () => {
    const serverClient = makeServerClient();
    (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });
    (updateReservationStatus as jest.Mock).mockResolvedValue({ id: "res-1" });

    await updateReservationStatusAction({
      reservationId: "res-1",
      status: "owner_contacted",
      note: "ok",
    });

    expect(updateReservationStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "res-1",
        status: "owner_contacted",
        actorId: "user-1",
        actorName: "Owner User",
        actorEmail: "owner@hotel.test",
      }),
      serverClient,
    );
  });

  it("passes server-derived actor ids on stay mutation with serverClient", async () => {
    const serverClient = makeServerClient();
    (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });
    (updateReservationStay as jest.Mock).mockResolvedValue({ id: "res-1" });

    await updateReservationStayAction({
      reservationId: "res-1",
      stayStatus: "checked_in",
      actualCheckInAt: "2026-04-22T00:00:00.000Z",
      checkInNote: "arrived",
    });

    expect(updateReservationStay).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "res-1",
        stayStatus: "checked_in",
        checkedInBy: "user-1",
        checkedOutBy: undefined,
      }),
      serverClient,
    );
  });

  it("throws when unauthenticated and does not mutate", async () => {
    (requireAuth as jest.Mock).mockRejectedValue(new Error("É preciso estar autenticado"));

    await expect(
      updateReservationStatusAction({ reservationId: "res-1", status: "owner_contacted" }),
    ).rejects.toThrow("É preciso estar autenticado");

    expect(updateReservationStatus).not.toHaveBeenCalled();
    expect(updateReservationStay).not.toHaveBeenCalled();
  });

  it("blocks mutation when reservation does not belong to authenticated owner", async () => {
    const serverClient = makeServerClient({ ownedHotel: false });
    (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });

    await expect(
      updateReservationStatusAction({ reservationId: "res-1", status: "owner_contacted" }),
    ).rejects.toThrow("Você não tem permissão para alterar esta reserva.");

    expect(updateReservationStatus).not.toHaveBeenCalled();
  });

  it("blocks stay mutation when reservation does not belong to authenticated owner", async () => {
    const serverClient = makeServerClient({ ownedHotel: false });
    (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });

    await expect(
      updateReservationStayAction({ reservationId: "res-1", stayStatus: "checked_in" }),
    ).rejects.toThrow("Você não tem permissão para alterar esta reserva.");

    expect(updateReservationStay).not.toHaveBeenCalled();
  });

  it("throws when reservation does not exist", async () => {
    const serverClient = makeServerClient({ reservationExists: false });
    (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });

    await expect(
      updateReservationStatusAction({ reservationId: "res-missing", status: "owner_contacted" }),
    ).rejects.toThrow("Reserva não encontrada.");

    expect(updateReservationStatus).not.toHaveBeenCalled();
  });

  describe("check-in signature status forwarding", () => {
    it("forwards checkInSignatureStatus='collected' when signature was provided", async () => {
      const serverClient = makeServerClient();
      (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });
      (updateReservationStay as jest.Mock).mockResolvedValue({ id: "res-1" });

      await updateReservationStayAction({
        reservationId: "res-1",
        stayStatus: "checked_in",
        actualCheckInAt: "2026-04-22T00:00:00.000Z",
        checkInSignatureStatus: "collected",
      });

      expect(updateReservationStay).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "res-1",
          stayStatus: "checked_in",
          checkInSignatureStatus: "collected",
        }),
        serverClient,
      );
    });

    it("forwards checkInSignatureStatus='skipped' when no signature was provided", async () => {
      const serverClient = makeServerClient();
      (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });
      (updateReservationStay as jest.Mock).mockResolvedValue({ id: "res-1" });

      await updateReservationStayAction({
        reservationId: "res-1",
        stayStatus: "checked_in",
        actualCheckInAt: "2026-04-22T00:00:00.000Z",
        checkInSignatureStatus: "skipped",
      });

      expect(updateReservationStay).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "res-1",
          stayStatus: "checked_in",
          checkInSignatureStatus: "skipped",
        }),
        serverClient,
      );
    });

    it("passes undefined checkInSignatureStatus when not provided", async () => {
      const serverClient = makeServerClient();
      (requireAuth as jest.Mock).mockResolvedValue({ user: mockUser, serverClient });
      (updateReservationStay as jest.Mock).mockResolvedValue({ id: "res-1" });

      await updateReservationStayAction({
        reservationId: "res-1",
        stayStatus: "checked_in",
        actualCheckInAt: "2026-04-22T00:00:00.000Z",
      });

      expect(updateReservationStay).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "res-1",
          stayStatus: "checked_in",
          checkInSignatureStatus: undefined,
        }),
        serverClient,
      );
    });
  });
});
