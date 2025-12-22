import { linkPetsToReservation } from "@/lib/supabase/reservationPets";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

describe("linkPetsToReservation", () => {
  it("persists pet linkage payload", async () => {
    const insert = jest.fn().mockResolvedValue({ error: null });
    const from = jest.fn().mockReturnValue({ insert });
    const client = { from } as unknown as SupabaseClient<Database>;

    await linkPetsToReservation(
      [
        {
          reservationId: "res-1",
          hotelId: "hotel-1",
          petId: "pet-1",
          petName: "Rex",
          species: "dog",
          notes: "Alergias",
        },
      ],
      client,
    );

    expect(from).toHaveBeenCalledWith("hotel_reservation_pets");
    expect(insert).toHaveBeenCalledWith([
      {
        reservation_id: "res-1",
        hotel_id: "hotel-1",
        pet_id: "pet-1",
        pet_name_snapshot: "Rex",
        pet_species_snapshot: "dog",
        notes: "Alergias",
      },
    ]);
  });
});
