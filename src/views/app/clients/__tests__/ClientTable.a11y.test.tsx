import { render, screen, fireEvent } from "@testing-library/react";
import { ClientTable } from "../ClientTable";
import type { ClientWithPets } from "@/domains/clients";

const mockClients: ClientWithPets[] = [
  {
    id: "client-1",
    full_name: "João Silva",
    whatsapp: "11999999999",
    email: "joao@test.com",
    notes: null,
    pets: [{ id: "pet-1", name: "Rex", species: "dog" }],
    last_seen_at: "2026-01-15",
  },
];

describe("ClientTable accessibility", () => {
  it("clickable rows have role='button' and tabIndex=0", () => {
    const { container } = render(
      <ClientTable clients={mockClients} onOpenDetails={() => {}} />
    );

    const row = container.querySelector("tbody tr");
    expect(row).toHaveAttribute("role", "button");
    expect(row).toHaveAttribute("tabIndex", "0");
  });

  it("clickable rows respond to Enter and Space keys", () => {
    const handleOpen = jest.fn();
    render(<ClientTable clients={mockClients} onOpenDetails={handleOpen} />);

    const row = screen.getByRole("button", { name: /João Silva/i });
    expect(row).toBeInTheDocument();

    fireEvent.keyDown(row, { key: "Enter" });
    expect(handleOpen).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(row, { key: " " });
    expect(handleOpen).toHaveBeenCalledTimes(2);
  });
});
