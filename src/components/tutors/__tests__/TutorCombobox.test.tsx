import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import type { TutorRecord } from "@/lib/supabase/tutors";
import { TutorCombobox } from "../TutorCombobox";

const mockSearchResults = [
  {
    id: "tutor-1",
    full_name: "Maria Silva",
    whatsapp: "11999999999",
    email: "maria@test.com",
    pet_count: 2,
    last_reservation_date: "2024-01-15",
    hotel_id: "hotel-1",
    normalized_name: "maria silva",
    normalized_whatsapp: "11999999999",
    created_at: "2024-01-01",
    updated_at: "2024-01-01",
    last_seen_at: null,
    notes: null,
  },
];

jest.mock("@/views/app/today/serverActions", () => ({
  searchTutorsAction: jest.fn(() => Promise.resolve([])),
}));

describe("TutorCombobox", () => {
  beforeEach(() => {
    jest.useFakeTimers({ legacyFakeTimers: false });
    const { searchTutorsAction } = jest.requireMock("@/views/app/today/serverActions");
    searchTutorsAction.mockResolvedValue([]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("inline mode", () => {
    it("renders search input directly without a popover trigger button", () => {
      const { searchTutorsAction } = jest.requireMock("@/views/app/today/serverActions");
      searchTutorsAction.mockResolvedValue(mockSearchResults);

      render(
        <TutorCombobox
          value={null}
          onChange={() => {}}
          onCreateNew={() => {}}
          hotelId="hotel-1"
          inline
        />
      );

      // In inline mode, there should be no button[role="combobox"] trigger
      // (cmdk's CommandInput internally uses role="combobox" on the input, which is fine)
      const comboboxButtons = screen.queryAllByRole("combobox").filter(
        (el) => el.tagName === "BUTTON"
      );
      expect(comboboxButtons).toHaveLength(0);

      // The search input should be directly accessible
      expect(screen.getByLabelText("Buscar tutor...")).toBeInTheDocument();
    });

    it("shows search results inline without opening a popover", async () => {
      const { searchTutorsAction } = jest.requireMock("@/views/app/today/serverActions");
      searchTutorsAction.mockResolvedValue(mockSearchResults);

      render(
        <TutorCombobox
          value={null}
          onChange={() => {}}
          onCreateNew={() => {}}
          hotelId="hotel-1"
          inline
        />
      );

      const searchInput = screen.getByLabelText("Buscar tutor...");
      fireEvent.change(searchInput, { target: { value: "Maria" } });

      // Advance timer for debounce
      await act(async () => {
        jest.advanceTimersByTime(350);
      });

      await waitFor(() => {
        expect(searchTutorsAction).toHaveBeenCalledWith("hotel-1", "Maria");
      });

      // Results should be visible without any popover interaction
      await waitFor(() => {
        expect(screen.getByText("Maria Silva")).toBeInTheDocument();
      });
    });

    it("allows selecting a tutor from inline results", async () => {
      const { searchTutorsAction } = jest.requireMock("@/views/app/today/serverActions");
      searchTutorsAction.mockResolvedValue(mockSearchResults);
      const handleChange = jest.fn();

      render(
        <TutorCombobox
          value={null}
          onChange={handleChange}
          onCreateNew={() => {}}
          hotelId="hotel-1"
          inline
        />
      );

      const searchInput = screen.getByLabelText("Buscar tutor...");
      fireEvent.change(searchInput, { target: { value: "Maria" } });

      await act(async () => {
        jest.advanceTimersByTime(350);
      });

      await waitFor(() => {
        expect(screen.getByText("Maria Silva")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText("Maria Silva"));

      expect(handleChange).toHaveBeenCalledWith(
        expect.objectContaining({ id: "tutor-1", full_name: "Maria Silva" })
      );
    });

    it("does not render a popover trigger button in inline mode even with a value", () => {
      const { searchTutorsAction } = jest.requireMock("@/views/app/today/serverActions");
      searchTutorsAction.mockResolvedValue([]);

      render(
        <TutorCombobox
          value={mockSearchResults[0] as TutorRecord}
          onChange={() => {}}
          onCreateNew={() => {}}
          hotelId="hotel-1"
          inline
        />
      );

      // Should show the selected tutor's name directly, not inside a button trigger
      const comboboxButtons = screen.queryAllByRole("combobox").filter(
        (el) => el.tagName === "BUTTON"
      );
      expect(comboboxButtons).toHaveLength(0);

      // Should show the selected tutor name
      expect(screen.getByText("Maria Silva")).toBeInTheDocument();
    });

    it("renders the inline clear action with a 44px touch target", () => {
      render(
        <TutorCombobox
          value={mockSearchResults[0] as TutorRecord}
          onChange={() => {}}
          onCreateNew={() => {}}
          hotelId="hotel-1"
          inline
        />
      );

      const clearButton = screen.getByRole("button", { name: "Limpar tutor selecionado" });

      expect(clearButton.className).toContain("h-11");
      expect(clearButton.className).toContain("w-11");
    });
  });

  describe("popover mode (default, non-inline)", () => {
    it("renders a combobox trigger button", () => {
      render(
        <TutorCombobox
          value={null}
          onChange={() => {}}
          onCreateNew={() => {}}
          hotelId="hotel-1"
        />
      );

      // In popover mode, there should be a combobox trigger button
      expect(screen.getByRole("combobox")).toBeInTheDocument();
    });
  });
});
