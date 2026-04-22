import { render, screen, fireEvent } from "@testing-library/react";
import { LandingFaq } from "../marketing/LandingFaq";

describe("LandingFaq", () => {
  const faqs = [
    { q: "Question 1", a: "Answer 1" },
    { q: "Question 2", a: "Answer 2" },
  ];

  it("renders questions correctly", () => {
    render(<LandingFaq faqs={faqs} />);
    expect(screen.getByText("Question 1")).toBeInTheDocument();
    expect(screen.getByText("Question 2")).toBeInTheDocument();
  });

  it("answers are initially hidden", () => {
    render(<LandingFaq faqs={faqs} />);
    expect(screen.queryByText("Answer 1")).not.toBeInTheDocument();
  });

  it("toggles answer visibility on click", () => {
    render(<LandingFaq faqs={faqs} />);

    const button = screen.getByText("Question 1").closest("button");
    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button!);

    expect(screen.getByText("Answer 1")).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(button!);
    expect(screen.queryByText("Answer 1")).not.toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("has correct accessibility attributes", () => {
    render(<LandingFaq faqs={faqs} />);

    const button = screen.getByText("Question 1").closest("button");
    fireEvent.click(button!);

    const region = screen.getByText("Answer 1");
    // These assertions will fail until implementation is updated
    // checking logic is sound though
    expect(button).toHaveAttribute("aria-controls");
    expect(region.id).toBe(button?.getAttribute("aria-controls"));
  });
});
