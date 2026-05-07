import React from "react";
import { render, screen } from "@testing-library/react";
import PublicPageSettings from "../PublicPageSettings";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// Mock hooks
jest.mock("@/hooks/useAuth");
jest.mock("@/hooks/useOnboardingStatus", () => ({
  useOnboardingStatus: jest.fn(),
}));
jest.mock("@/lib/feedback", () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
  showQuickSuccess: jest.fn(),
  showInfo: jest.fn(),
}));
// Mock react-query
jest.mock("@tanstack/react-query", () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock("@/contexts/OnboardingExperienceContext", () => ({
  useOnboardingExperience: () => ({
    openOnboardingModal: jest.fn(),
  }),
}));
// Mock next/link
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

// Mock Lucide icons to avoid render issues in test environment
jest.mock("lucide-react", () => ({
  ...jest.requireActual("lucide-react"),
  Loader2: () => <div data-testid="loader" />,
  Palette: () => <div />,
  ImagePlus: () => <div />,
  Check: () => <div />,
  Copy: () => <div />,
  ExternalLink: () => <div />,
  Eye: () => <div />,
  EyeOff: () => <div />,
  Shield: () => <div />,
  Sparkles: () => <div />,
}));

describe("PublicPageSettings Accessibility", () => {
  beforeEach(() => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
    });
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      refetch: jest.fn(),
    });
    (useQueryClient as jest.Mock).mockReturnValue({
      setQueryData: jest.fn(),
      invalidateQueries: jest.fn(),
    });
    (useMutation as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
    });
  });

  it("links the character counter to the description textarea via aria-describedby", () => {
    (useQuery as jest.Mock).mockReturnValue({
      data: {
        id: "hotel-123",
        slug: "test-hotel",
        is_published: true,
        show_whatsapp_public: true,
        show_email_public: true,
        show_hours_public: true,
        show_description_public: true,
        requires_vaccination: false,
        check_in_time: "14:00",
        check_out_time: "12:00",
        description: "Test description",
        notes: null,
        cover_image_url: null,
        logo_url: null,
        accent_color: "#000000",
        whatsapp: "123",
        email: "test@test.com",
      },
      isLoading: false,
    });

    render(<PublicPageSettings />);

    // Now this should work because we added htmlFor/id
    const textarea = screen.getByLabelText("Bio / Descrição");
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveAttribute("id", "hotel-description");
    expect(textarea).toHaveAttribute("aria-describedby", "hotel-description-counter");

    const counter = screen.getByText("16/500");
    expect(counter).toHaveAttribute("id", "hotel-description-counter");
  });

  it("links the accent color input to its label", () => {
    (useQuery as jest.Mock).mockReturnValue({
        data: {
          id: "hotel-123",
          accent_color: "#7C3AED",
          description: "",
          is_published: true,
          show_whatsapp_public: true,
          show_email_public: true,
          show_hours_public: true,
          show_description_public: true,
          requires_vaccination: false,
          check_in_time: "14:00",
          check_out_time: "12:00",
          cover_image_url: null,
          logo_url: null,
          whatsapp: "123",
          email: "test@test.com",
          slug: "test",
        },
        isLoading: false,
      });

      render(<PublicPageSettings />);

      // Now this should work because we added htmlFor/id
      // Note: "Cor de Destaque" is the text content of the label
      const linkedInput = screen.getByLabelText("Cor de Destaque");
      expect(linkedInput).toBeInTheDocument();
      expect(linkedInput).toHaveAttribute("id", "hotel-accent-color");
      expect(linkedInput).toHaveAttribute("type", "color");
  });
});
