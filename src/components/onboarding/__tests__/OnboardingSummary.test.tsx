/**
 * Regression tests for OnboardingSummary phone formatting.
 * Verifies formatPhone handles both 10-digit (landline) and 11-digit (mobile)
 * Brazilian phone numbers correctly.
 *
 * Bug: Summary previously failed to format 10-digit numbers, displaying raw digits.
 */
import { render, screen } from "@testing-library/react";
import { OnboardingSummary } from "@/components/onboarding/OnboardingSummary";
import type { Step1Data, Step2Data, Step3Data } from "@/lib/schemas/onboardingSchemas";

jest.mock("@/components/ui/card", () => ({
  Card: ({ children, className }: React.PropsWithChildren<{ className?: string }>) => (
    <div className={className}>{children}</div>
  ),
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant }: React.PropsWithChildren<{ variant?: string }>) => (
    <span data-variant={variant}>{children}</span>
  ),
}));

const buildStep1 = (whatsapp: string): Step1Data => ({
  hotelName: "Hotel Teste",
  address: {
    cep: "12345678",
    street: "Rua Um",
    number: "10",
    neighborhood: "Centro",
    city: "São Paulo",
    state: "SP",
  },
  whatsapp,
  showWhatsappPublic: true,
  email: "teste@hotel.com",
  showEmailPublic: true,
  checkInTime: "14:00",
  checkOutTime: "12:00",
  showHoursPublic: true,
});

const buildStep2 = (): Step2Data => ({
  acceptsDogs: true,
  acceptsCats: false,
  dogSizes: ["small"],
  notes: "",
});

const buildStep3 = (): Step3Data => ({
  requiresVaccination: true,
  description: "Hotel boutique para cães de pequeno porte.",
  showDescriptionPublic: true,
  coverImage: undefined,
  coverImageUrl: null,
});

describe("OnboardingSummary phone formatting", () => {
  it("formats 11-digit mobile WhatsApp correctly", () => {
    render(
      <OnboardingSummary
        step1Data={buildStep1("11999999999")}
        step2Data={buildStep2()}
        step3Data={buildStep3()}
      />
    );

    expect(screen.getByText("(11) 99999-9999")).toBeInTheDocument();
  });

  it("formats 10-digit landline WhatsApp correctly", () => {
    render(
      <OnboardingSummary
        step1Data={buildStep1("1133334444")}
        step2Data={buildStep2()}
        step3Data={buildStep3()}
      />
    );

    expect(screen.getByText("(11) 3333-4444")).toBeInTheDocument();
  });

  it("formats 11-digit mobile from different area code correctly", () => {
    render(
      <OnboardingSummary
        step1Data={buildStep1("21987654321")}
        step2Data={buildStep2()}
        step3Data={buildStep3()}
      />
    );

    expect(screen.getByText("(21) 98765-4321")).toBeInTheDocument();
  });

  it("formats 10-digit landline from different area code correctly", () => {
    render(
      <OnboardingSummary
        step1Data={buildStep1("2130304040")}
        step2Data={buildStep2()}
        step3Data={buildStep3()}
      />
    );

    expect(screen.getByText("(21) 3030-4040")).toBeInTheDocument();
  });

  it("shows WhatsApp visibility badge", () => {
    render(
      <OnboardingSummary
        step1Data={buildStep1("11999999999")}
        step2Data={buildStep2()}
        step3Data={buildStep3()}
      />
    );

    // Two "Visível" badges appear (whatsapp + email), use findAllByText
    const badges = screen.getAllByText("Visível");
    expect(badges.length).toBeGreaterThan(0);
  });

  it("handles empty WhatsApp gracefully without crashing", () => {
    render(
      <OnboardingSummary
        step1Data={buildStep1("")}
        step2Data={buildStep2()}
        step3Data={buildStep3()}
      />
    );

    // Should render without crashing; phone icon row should be present
    expect(screen.getByText(/Hotel Teste/i)).toBeInTheDocument();
  });
});
