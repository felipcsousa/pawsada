import React from "react";
import { render, screen } from "@testing-library/react";
import { ReservationListSection } from "../ReservationListSection";
import * as useMobileHook from "@/hooks/use-mobile";

// Mock dependencies
jest.mock("../CompactReservationCard", () => ({
  CompactReservationCard: () => <div data-testid="mobile-card">Mobile Card</div>,
}));

jest.mock("../ReservationTable", () => ({
  ReservationTable: () => <div data-testid="desktop-table">Desktop Table</div>,
}));

jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: () => <div data-testid="skeleton" />,
}));

// Mock the hook
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobileNullable: jest.fn(),
}));

describe("ReservationListSection", () => {
  const defaultProps = {
    items: [{ type: "single", reservation: { id: "1" } } as any],
    isLoading: false,
    onOpenDetails: jest.fn(),
    filterLabel: "All",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders both views when useIsMobileNullable is undefined (SSR)", () => {
    (useMobileHook.useIsMobileNullable as jest.Mock).mockReturnValue(undefined);
    render(<ReservationListSection {...defaultProps} />);

    // Both should be in the document
    expect(screen.getByTestId("mobile-card")).toBeInTheDocument();
    expect(screen.getByTestId("desktop-table")).toBeInTheDocument();
  });

  it("renders only mobile view when useIsMobileNullable is true", () => {
    (useMobileHook.useIsMobileNullable as jest.Mock).mockReturnValue(true);
    render(<ReservationListSection {...defaultProps} />);

    expect(screen.getByTestId("mobile-card")).toBeInTheDocument();
    expect(screen.queryByTestId("desktop-table")).not.toBeInTheDocument();
  });

  it("renders only desktop view when useIsMobileNullable is false", () => {
    (useMobileHook.useIsMobileNullable as jest.Mock).mockReturnValue(false);
    render(<ReservationListSection {...defaultProps} />);

    expect(screen.queryByTestId("mobile-card")).not.toBeInTheDocument();
    expect(screen.getByTestId("desktop-table")).toBeInTheDocument();
  });

  it("renders loading skeletons when isLoading is true", () => {
    render(<ReservationListSection {...defaultProps} isLoading={true} />);
    expect(screen.getAllByTestId("skeleton")).toHaveLength(5);
  });

  it("renders empty state when items are empty", () => {
    render(<ReservationListSection {...defaultProps} items={[]} />);
    expect(screen.getByText(/Nenhuma reserva em/)).toBeInTheDocument();
  });
});
