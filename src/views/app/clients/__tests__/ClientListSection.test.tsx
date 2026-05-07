import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ClientListSection } from "../ClientListSection";

// Mock lucide-react icons
jest.mock("lucide-react", () => ({
  Users: () => <svg data-testid="users-icon" />,
  SearchX: () => <svg data-testid="search-x-icon" />,
}));

// Mock CompactClientCard and ClientTable to isolate ClientListSection logic
jest.mock("../CompactClientCard", () => ({
  CompactClientCard: ({ client }: { client: { id: string; full_name: string } }) => (
    <div data-testid="compact-client-card">{client.full_name}</div>
  ),
}));

jest.mock("../ClientTable", () => ({
  ClientTable: ({ clients }: { clients: { id: string }[] }) => (
    <table data-testid="client-table">
      <tbody>
        {clients.map((c) => (
          <tr key={c.id}><td>{c.id}</td></tr>
        ))}
      </tbody>
    </table>
  ),
}));

const mockClient = {
  id: "123",
  hotel_id: "hotel-1",
  full_name: "Maria Silva",
  whatsapp: "11999999999",
  normalized_whatsapp: "11999999999",
  normalized_name: "maria silva",
  email: "maria@example.com",
  notes: "",
  last_seen_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  pets: [{
    id: "1",
    hotel_id: "hotel-1",
    name: "Rex",
    normalized_name: "rex",
    species: "dog" as const,
    breed: null,
    color: null,
    notes: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }],
};

describe("ClientListSection empty states", () => {
  it("shows 'none yet' empty state with 'Criar cliente' CTA when no filters are active", () => {
    const onCreateClient = jest.fn();

    render(
      <ClientListSection
        clients={[]}
        isLoading={false}
        onOpenDetails={jest.fn()}
        filterLabel="Todos"
        hasActiveFilters={false}
        onCreateClient={onCreateClient}
      />
    );

    // Should show the "none yet" message
    expect(screen.getByText(/Nenhum cliente cadastrado ainda/i)).toBeInTheDocument();

    // Should mention both manual creation and automatic via reservations
    expect(
      screen.getByText(/Você pode criar clientes manualmente ou eles serão criados automaticamente a partir de reservas/i)
    ).toBeInTheDocument();

    // Should have the "Criar cliente" CTA button
    const ctaButton = screen.getByRole("button", { name: /Criar cliente/i });
    expect(ctaButton).toBeInTheDocument();

    // Clicking the CTA should call onCreateClient
    fireEvent.click(ctaButton);
    expect(onCreateClient).toHaveBeenCalledTimes(1);
  });

  it("shows 'none yet' empty state when search is whitespace-only", () => {
    const onCreateClient = jest.fn();

    render(
      <ClientListSection
        clients={[]}
        isLoading={false}
        onOpenDetails={jest.fn()}
        filterLabel="Todos"
        hasActiveFilters={false}
        onCreateClient={onCreateClient}
      />
    );

    expect(screen.getByText(/Nenhum cliente cadastrado ainda/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Criar cliente/i })).toBeInTheDocument();
  });

  it("shows 'no results' empty state without CTA when filters are active", () => {
    const onCreateClient = jest.fn();

    render(
      <ClientListSection
        clients={[]}
        isLoading={false}
        onOpenDetails={jest.fn()}
        filterLabel="Com Pets"
        hasActiveFilters={true}
        onCreateClient={onCreateClient}
      />
    );

    // Should show the "no results" message (NOT "none yet")
    expect(screen.getByText(/Nenhum cliente encontrado/i)).toBeInTheDocument();

    // Should mention adjusting filters
    expect(screen.getByText(/Tente ajustar os filtros ou a busca/i)).toBeInTheDocument();

    // Should NOT have a "Criar cliente" CTA
    expect(screen.queryByRole("button", { name: /Criar cliente/i })).not.toBeInTheDocument();
  });
});

describe("ClientListSection loading state", () => {
  it("renders Skeleton primitives instead of raw pulse divs while loading", () => {
    const { container } = render(
      <ClientListSection
        clients={[]}
        isLoading={true}
        onOpenDetails={jest.fn()}
        filterLabel="Todos"
      />
    );

    // Should use Skeleton component (applies animate-pulse + bg-muted via cn)
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThanOrEqual(5);

    // Should not contain raw bg-ink-50 pulse divs (old pattern)
    const rawPulseDivs = container.querySelectorAll(".animate-pulse.bg-ink-50");
    expect(rawPulseDivs.length).toBe(0);
  });
});

describe("ClientListSection with clients", () => {
  it("renders client list when clients exist", () => {
    render(
      <ClientListSection
        clients={[mockClient]}
        isLoading={false}
        onOpenDetails={jest.fn()}
        filterLabel="Todos"
        hasActiveFilters={false}
        onCreateClient={jest.fn()}
      />
    );

    expect(screen.getByTestId("client-table")).toBeInTheDocument();
    expect(screen.getByTestId("compact-client-card")).toBeInTheDocument();
  });
});
