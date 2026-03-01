import { render, screen } from "@testing-library/react";
import CalendarLoading from "./loading";

describe("CalendarLoading", () => {
  it("renders header skeleton", () => {
    render(<CalendarLoading />);
    expect(screen.getByTestId("calendar-loading-header")).toBeInTheDocument();
  });

  it("renders 7 weekday header skeletons", () => {
    render(<CalendarLoading />);
    const weekdaySkeletons = screen.getAllByTestId("calendar-loading-weekday");
    expect(weekdaySkeletons).toHaveLength(7);
  });

  it("renders 42 day cell skeletons", () => {
    render(<CalendarLoading />);
    const daySkeletons = screen.getAllByTestId("calendar-loading-day");
    expect(daySkeletons).toHaveLength(42);
  });

  it("renders agenda panel skeleton on desktop", () => {
    render(<CalendarLoading />);
    expect(screen.getByTestId("calendar-loading-agenda")).toBeInTheDocument();
  });

  it("renders filter skeletons", () => {
    render(<CalendarLoading />);
    const filterSection = screen.getByTestId("calendar-loading-filters");
    expect(filterSection).toBeInTheDocument();
    // Should have 2 filter skeletons (check for the pulse animation divs)
    const skeletons = filterSection.querySelectorAll(".animate-pulse");
    expect(skeletons).toHaveLength(2);
  });

  it("renders main content grid with correct structure", () => {
    render(<CalendarLoading />);
    const mainContent = screen.getByTestId("calendar-loading-main-content");
    expect(mainContent).toBeInTheDocument();
    expect(mainContent).toHaveClass("grid");
  });
});
