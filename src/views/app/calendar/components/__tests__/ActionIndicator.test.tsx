import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "@jest/globals";
import { ActionIndicator } from "../ActionIndicator";

describe("ActionIndicator", () => {
  describe("pending actions", () => {
    it("renders nothing when not current month", () => {
      const { container } = render(
        <ActionIndicator
          count={3}
          primaryType="pending"
          isCurrentMonth={false}
        />
      );
      expect(container.firstChild).toBeNull();
    });

    it("renders nothing when count is 0 and no historical activity", () => {
      const { container } = render(
        <ActionIndicator
          count={0}
          primaryType={null}
          isCurrentMonth={true}
          hasHistoricalActivity={false}
        />
      );
      expect(container.firstChild).toBeNull();
    });

    it("renders nothing when primaryType is null and no historical activity", () => {
      const { container } = render(
        <ActionIndicator
          count={3}
          primaryType={null}
          isCurrentMonth={true}
          hasHistoricalActivity={false}
        />
      );
      expect(container.firstChild).toBeNull();
    });

    it("renders dot only when count is 1", () => {
      render(
        <ActionIndicator
          count={1}
          primaryType="checkin"
          isCurrentMonth={true}
        />
      );

      expect(screen.getByTestId("action-dot")).toBeInTheDocument();
      expect(screen.queryByTestId("action-badge")).toBeNull();
      expect(screen.queryByTestId("historical-dot")).toBeNull();
    });

    it("renders dot only when count is 2", () => {
      render(
        <ActionIndicator
          count={2}
          primaryType="checkin"
          isCurrentMonth={true}
        />
      );

      expect(screen.getByTestId("action-dot")).toBeInTheDocument();
      expect(screen.queryByTestId("action-badge")).toBeNull();
    });

    it("renders dot and badge when count is 3", () => {
      render(
        <ActionIndicator
          count={3}
          primaryType="pending"
          isCurrentMonth={true}
        />
      );

      expect(screen.getByTestId("action-dot")).toBeInTheDocument();
      expect(screen.getByTestId("action-badge")).toHaveTextContent("3");
    });

    it("renders dot and badge when count is more than 3", () => {
      render(
        <ActionIndicator
          count={5}
          primaryType="pending"
          isCurrentMonth={true}
        />
      );

      expect(screen.getByTestId("action-dot")).toBeInTheDocument();
      expect(screen.getByTestId("action-badge")).toHaveTextContent("5");
    });

    it("uses correct color for pending priority", () => {
      render(
        <ActionIndicator
          count={1}
          primaryType="pending"
          isCurrentMonth={true}
        />
      );

      const dot = screen.getByTestId("action-dot");
      expect(dot).toHaveClass("bg-warning-500");
    });

    it("uses correct color for checkin priority", () => {
      render(
        <ActionIndicator
          count={1}
          primaryType="checkin"
          isCurrentMonth={true}
        />
      );

      const dot = screen.getByTestId("action-dot");
      expect(dot).toHaveClass("bg-success-500");
    });

    it("uses correct color for checkout priority", () => {
      render(
        <ActionIndicator
          count={1}
          primaryType="checkout"
          isCurrentMonth={true}
        />
      );

      const dot = screen.getByTestId("action-dot");
      expect(dot).toHaveClass("bg-info-500");
    });

    it("has accessible aria-label on badge", () => {
      render(
        <ActionIndicator
          count={5}
          primaryType="pending"
          isCurrentMonth={true}
        />
      );

      expect(screen.getByLabelText("5 ações pendentes")).toBeInTheDocument();
    });
  });

  describe("historical activity", () => {
    it("renders historical dot when only historical activity exists", () => {
      render(
        <ActionIndicator
          count={0}
          primaryType={null}
          isCurrentMonth={true}
          completedCount={1}
          hasHistoricalActivity={true}
        />
      );

      expect(screen.queryByTestId("action-dot")).toBeNull();
      expect(screen.queryByTestId("action-badge")).toBeNull();
      expect(screen.getByTestId("historical-dot")).toBeInTheDocument();
    });

    it("renders historical dot with correct aria-label for single action", () => {
      render(
        <ActionIndicator
          count={0}
          primaryType={null}
          isCurrentMonth={true}
          completedCount={1}
          hasHistoricalActivity={true}
        />
      );

      expect(screen.getByLabelText("1 ação concluída")).toBeInTheDocument();
    });

    it("renders historical dot with correct aria-label for multiple actions", () => {
      render(
        <ActionIndicator
          count={0}
          primaryType={null}
          isCurrentMonth={true}
          completedCount={3}
          hasHistoricalActivity={true}
        />
      );

      expect(screen.getByLabelText("3 ações concluídas")).toBeInTheDocument();
    });

    it("uses neutral color for historical dot", () => {
      render(
        <ActionIndicator
          count={0}
          primaryType={null}
          isCurrentMonth={true}
          completedCount={1}
          hasHistoricalActivity={true}
        />
      );

      const dot = screen.getByTestId("historical-dot");
      expect(dot).toHaveClass("bg-ink-400");
    });

    it("renders nothing when not current month even with historical activity", () => {
      const { container } = render(
        <ActionIndicator
          count={0}
          primaryType={null}
          isCurrentMonth={false}
          completedCount={1}
          hasHistoricalActivity={true}
        />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("combined pending and historical", () => {
    it("shows only pending indicator when both exist (pending takes precedence)", () => {
      render(
        <ActionIndicator
          count={2}
          primaryType="checkin"
          isCurrentMonth={true}
          completedCount={1}
          hasHistoricalActivity={true}
        />
      );

      expect(screen.getByTestId("action-dot")).toBeInTheDocument();
      expect(screen.queryByTestId("historical-dot")).toBeNull();
    });
  });
});
