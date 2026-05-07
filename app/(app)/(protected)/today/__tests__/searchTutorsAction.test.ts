import { searchTutorsAction } from "../actions";
import { requireHotelOwner } from "@/lib/actions/commonActionUtils";
import { searchTutors } from "@/domains/clients";

jest.mock("@/lib/actions/commonActionUtils");
jest.mock("@/domains/clients", () => ({
  searchTutors: jest.fn().mockResolvedValue([]),
}));
jest.mock("@/integrations/supabase/serviceRoleClient", () => ({
  supabaseServiceRole: {
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
      }),
    }),
  },
}));

const mockRequireHotelOwner = requireHotelOwner as jest.MockedFunction<typeof requireHotelOwner>;
const mockSearchTutors = searchTutors as jest.MockedFunction<typeof searchTutors>;

describe("searchTutorsAction", () => {
  const mockServerClient = {
    from: jest.fn(),
    auth: { getUser: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockRequireHotelOwner.mockResolvedValue({
      user: { id: "user-1" } as never,
      serverClient: mockServerClient as never,
      hotel: { id: "hotel-1", owner_id: "user-1" },
    });
  });

  it("passes the authenticated serverClient to searchTutors", async () => {
    await searchTutorsAction("hotel-1", "Maria");

    expect(mockSearchTutors).toHaveBeenCalledTimes(1);

    const callArgs = mockSearchTutors.mock.calls[0][0];

    // The critical assertion: the server client must be forwarded
    // so the query runs with the user's session, not the browser client fallback
    expect(callArgs).toEqual(
      expect.objectContaining({
        client: mockServerClient,
        hotelId: "hotel-1",
        query: "Maria",
        limit: 10,
      })
    );
  });

  it("passes the hotel id from requireHotelOwner, not the raw argument", async () => {
    await searchTutorsAction("hotel-42", "João");

    // searchTutorsAction delegates hotel resolution to requireHotelOwner,
    // so searchTutors receives the hotel id from the auth context, not the raw param.
    // This ensures only authorized hotels are queried.
    expect(mockSearchTutors).toHaveBeenCalledWith(
      expect.objectContaining({
        hotelId: "hotel-1", // comes from mockRequireHotelOwner's hotel.id
        query: "João",
      })
    );
  });
});
