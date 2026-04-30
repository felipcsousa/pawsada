import { render, screen, fireEvent } from "@testing-library/react";
import { TutorCombobox } from "../TutorCombobox";

jest.mock("@/views/app/today/serverActions", () => ({
  searchTutorsAction: jest.fn(() => Promise.resolve([])),
}));

jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const mockTutor = {
  id: "tutor-1",
  full_name: "Maria Silva",
  whatsapp: "11999999999",
  email: "maria@test.com",
  pet_count: 2,
  last_reservation_date: null,
};

describe("TutorCombobox accessibility", () => {
  it("renders the inline clear action with a 44px touch target", () => {
    render(
      <TutorCombobox
        value={mockTutor}
        onChange={() => {}}
        onCreateNew={() => {}}
        hotelId="hotel-1"
      />
    );

    const clearButton = screen.getByLabelText("Limpar tutor selecionado");

    expect(clearButton.className).toContain("h-11");
    expect(clearButton.className).toContain("w-11");
  });

  it("clear button is not nested inside the trigger button", () => {
    render(
      <TutorCombobox
        value={mockTutor}
        onChange={() => {}}
        onCreateNew={() => {}}
        hotelId="hotel-1"
      />
    );

    const clearButton = screen.getByLabelText("Limpar tutor selecionado");
    const closestButton = clearButton.parentElement?.closest("button");
    expect(closestButton).toBeNull();
  });

  it("clear button calls onChange with null", () => {
    const handleChange = jest.fn();
    render(
      <TutorCombobox
        value={mockTutor}
        onChange={handleChange}
        onCreateNew={() => {}}
        hotelId="hotel-1"
      />
    );

    const clearButton = screen.getByLabelText("Limpar tutor selecionado");
    fireEvent.click(clearButton);
    expect(handleChange).toHaveBeenCalledWith(null);
  });
});
