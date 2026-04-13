import { describe, it, expect, jest } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import { CalendarMonthGrid } from "../CalendarMonthGrid";
import type { CalendarDayMetrics } from "../../types";

describe("CalendarMonthGrid", () => {
  const createDay = (
    isoDate: string,
    dayNumber: number,
    overrides: Partial<CalendarDayMetrics> = {}
  ): CalendarDayMetrics => ({
    isoDate,
    dayNumber,
    isCurrentMonth: true,
    isToday: false,
    isSelected: false,
    checkins: 0,
    checkouts: 0,
    inHousePets: 0,
    pendingCount: 0,
    reservations: [],
    ...overrides,
  });

  const weekdayHeaders = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];

  // Helper to generate valid dates for a 6-week calendar grid (Mar 1 - Apr 11, 2026)
  const generate42Days = (): CalendarDayMetrics[] => {
    const days: CalendarDayMetrics[] = [];
    // March 1-31, then April 1-11
    for (let i = 1; i <= 31; i++) {
      days.push(createDay(`2026-03-${String(i).padStart(2, "0")}`, i));
    }
    for (let i = 1; i <= 11; i++) {
      days.push(createDay(`2026-04-${String(i).padStart(2, "0")}`, i, { isCurrentMonth: false }));
    }
    return days;
  };

  describe("weekday headers", () => {
    it("should render all 7 weekday headers", () => {
      const days = generate42Days();
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      weekdayHeaders.forEach((header) => {
        expect(screen.getByText(header)).toBeInTheDocument();
      });
    });

    it("should display headers in correct order", () => {
      const days = generate42Days();
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const headerElements = weekdayHeaders.map((header) =>
        screen.getByText(header)
      );

      weekdayHeaders.forEach((header, index) => {
        expect(headerElements[index]).toHaveTextContent(header);
      });
    });
  });

  describe("day grid", () => {
    it("should render all 42 days", () => {
      const days = generate42Days();
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      // Each day button should have an aria-label
      const dayButtons = screen.getAllByRole("button");
      // 42 days + potentially other buttons (if any)
      const dayButtonsOnly = dayButtons.filter((btn) =>
        btn.getAttribute("aria-label")?.includes("/2026")
      );
      expect(dayButtonsOnly).toHaveLength(42);
    });

    it("should display day numbers", () => {
      const days = [
        createDay("2026-03-10", 10),
        createDay("2026-03-11", 11),
        createDay("2026-03-15", 15),
      ];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      expect(screen.getByText("10")).toBeInTheDocument();
      expect(screen.getByText("11")).toBeInTheDocument();
      expect(screen.getByText("15")).toBeInTheDocument();
    });
  });

  describe("onSelectDate callback", () => {
    it("should call onSelectDate with correct ISO date when day is clicked", () => {
      const days = [
        createDay("2026-03-15", 15),
        createDay("2026-03-16", 16),
      ];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const day15Button = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      fireEvent.click(day15Button);

      expect(onSelectDate).toHaveBeenCalledWith("2026-03-15");
      expect(onSelectDate).toHaveBeenCalledTimes(1);
    });

    it("should call onSelectDate with different ISO dates for different days", () => {
      const days = [
        createDay("2026-03-15", 15),
        createDay("2026-03-16", 16),
      ];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const day15Button = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      const day16Button = screen.getByRole("button", {
        name: /16\/03\/2026/,
      });

      fireEvent.click(day15Button);
      expect(onSelectDate).toHaveBeenCalledWith("2026-03-15");

      fireEvent.click(day16Button);
      expect(onSelectDate).toHaveBeenCalledWith("2026-03-16");

      expect(onSelectDate).toHaveBeenCalledTimes(2);
    });
  });

  describe("day styling", () => {
    it("should apply white background for current month days", () => {
      const days = [createDay("2026-03-15", 15, { isCurrentMonth: true })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("bg-white");
    });

    it("should apply gray background for non-current month days", () => {
      const days = [createDay("2026-02-28", 28, { isCurrentMonth: false })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /28\/02\/2026/,
      });
      expect(dayButton).toHaveClass("bg-ink-50/40");
    });

    it("should apply selected styling when isSelected is true", () => {
      const days = [createDay("2026-03-15", 15, { isSelected: true })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("border-brand-500", "ring-1");
    });

    it("should apply today styling when isToday is true", () => {
      const days = [createDay("2026-03-15", 15, { isToday: true })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("bg-brand-50");
    });

    it("should combine selected and today styling correctly", () => {
      const days = [
        createDay("2026-03-15", 15, { isSelected: true, isToday: true }),
      ];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("bg-brand-50", "border-brand-500", "ring-1");
    });
  });

  describe("status dots", () => {
    it("should show checkins dot when checkins > 0", () => {
      const days = [createDay("2026-03-15", 15, { checkins: 2 })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      const dotsContainer = dayButton.querySelector("[data-testid='status-dots']");
      expect(dotsContainer).toBeInTheDocument();
      expect(dotsContainer?.querySelector(".bg-success-500")).toBeInTheDocument();
    });

    it("should show checkouts dot when checkouts > 0", () => {
      const days = [createDay("2026-03-15", 15, { checkouts: 1 })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      const dotsContainer = dayButton.querySelector("[data-testid='status-dots']");
      expect(dotsContainer).toBeInTheDocument();
      expect(dotsContainer?.querySelector(".bg-info-500")).toBeInTheDocument();
    });

    it("should show pending dot when pendingCount > 0", () => {
      const days = [createDay("2026-03-15", 15, { pendingCount: 3 })];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      const dotsContainer = dayButton.querySelector("[data-testid='status-dots']");
      expect(dotsContainer).toBeInTheDocument();
      expect(dotsContainer?.querySelector(".bg-warning-500")).toBeInTheDocument();
    });

    it("should show all status dots when all metrics > 0", () => {
      const days = [
        createDay("2026-03-15", 15, {
          checkins: 2,
          checkouts: 1,
          pendingCount: 3,
        }),
      ];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      const dotsContainer = dayButton.querySelector("[data-testid='status-dots']");
      expect(dotsContainer?.querySelector(".bg-success-500")).toBeInTheDocument();
      expect(dotsContainer?.querySelector(".bg-info-500")).toBeInTheDocument();
      expect(dotsContainer?.querySelector(".bg-warning-500")).toBeInTheDocument();
    });

    it("should not show status dots container when all metrics are 0", () => {
      const days = [createDay("2026-03-15", 15)];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      const dotsContainer = dayButton.querySelector("[data-testid='status-dots']");
      expect(dotsContainer).not.toBeInTheDocument();
    });
  });

  describe("accessibility", () => {
    it("should have proper aria-label for each day button", () => {
      const days = [
        createDay("2026-03-15", 15),
        createDay("2026-03-16", 16),
      ];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      expect(
        screen.getByRole("button", { name: /15\/03\/2026/ })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /16\/03\/2026/ })
      ).toBeInTheDocument();
    });

    it("should be keyboard accessible", () => {
      const days = [createDay("2026-03-15", 15)];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveAttribute("tabIndex", "0");
    });
  });

  describe("mobile-first responsive design", () => {
    it("should have min-h-16 class for mobile touch targets", () => {
      const days = [createDay("2026-03-15", 15)];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("min-h-[56px]");
    });

    it("should have text-xs for mobile font size", () => {
      const days = [createDay("2026-03-15", 15)];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("text-xs");
    });

    it("should have md:min-h-20 for desktop height", () => {
      const days = [createDay("2026-03-15", 15)];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("md:min-h-20");
    });

    it("should have md:text-sm for desktop font size", () => {
      const days = [createDay("2026-03-15", 15)];
      const onSelectDate = jest.fn();

      render(<CalendarMonthGrid days={days} onSelectDate={onSelectDate} />);

      const dayButton = screen.getByRole("button", {
        name: /15\/03\/2026/,
      });
      expect(dayButton).toHaveClass("md:text-sm");
    });
  });
});
