import { fireEvent, render, screen } from "@testing-library/react";
import { ClientFilterSection } from "../ClientFilterSection";

describe("ClientFilterSection accessibility", () => {
  const counts = {
    all: 12,
    with_pets: 9,
    recent: 3,
  };

  it("renders filter controls as explicit toggle buttons", () => {
    render(
      <ClientFilterSection
        currentFilter="all"
        onFilterChange={() => {}}
        counts={counts}
      />
    );

    const allButton = screen.getByRole("button", { name: /Todos/i });
    const withPetsButton = screen.getByRole("button", { name: /Com Pets/i });

    expect(allButton).toHaveAttribute("type", "button");
    expect(withPetsButton).toHaveAttribute("type", "button");
    expect(allButton).toHaveAttribute("aria-pressed", "true");
    expect(withPetsButton).toHaveAttribute("aria-pressed", "false");
  });

  it("applies visible keyboard focus styles to filter buttons", () => {
    render(
      <ClientFilterSection
        currentFilter="all"
        onFilterChange={() => {}}
        counts={counts}
      />
    );

    const allButton = screen.getByRole("button", { name: /Todos/i });
    expect(allButton.className).toContain("focus-visible:ring-2");
    expect(allButton.className).toContain("focus-visible:ring-brand-400");
    expect(allButton.className).toContain("focus-visible:ring-offset-2");
  });

  it("calls onFilterChange when selecting a new filter", () => {
    const onFilterChange = jest.fn();

    render(
      <ClientFilterSection
        currentFilter="all"
        onFilterChange={onFilterChange}
        counts={counts}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Recentes/i }));
    expect(onFilterChange).toHaveBeenCalledWith("recent");
  });
});
