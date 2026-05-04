import { render, screen } from "@testing-library/react";
import { StatsHero } from "../StatsHero";

describe("StatsHero", () => {
  it("renders dashboard actions as non-submit buttons with stable labels", () => {
    render(
      <StatsHero
        totalRevenue={1200}
        occupancyRate={80}
        variation={5}
        onNewBooking={jest.fn()}
        onQuickCheckin={jest.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Nova reserva" })).toHaveAttribute("type", "button");
    expect(screen.getByRole("button", { name: "Check-in rápido" })).toHaveAttribute("type", "button");
  });
});
