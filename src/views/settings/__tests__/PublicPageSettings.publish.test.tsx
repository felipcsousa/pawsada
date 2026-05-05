import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import PublicPageSettings from "../PublicPageSettings";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { updateHotel, hotelKeys } from "@/domains/hotels";

const toastMock = jest.fn();

jest.mock("@/hooks/useAuth");
jest.mock("@/hooks/useOnboardingStatus");
jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
}));
jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  updateHotel: jest.fn(),
  fetchHotelByOwner: jest.fn(),
}));
jest.mock("@tanstack/react-query", () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock("@/contexts/OnboardingExperienceContext", () => ({
  useOnboardingExperience: () => ({
    openOnboardingModal: jest.fn(),
  }),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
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

describe("PublicPageSettings publish sync", () => {
  const setQueryData = jest.fn();
  const refetchOnboardingStatus = jest.fn().mockResolvedValue(undefined);

  const baseHotel = {
    id: "hotel-123",
    slug: "test-hotel",
    is_published: false,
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
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
    });
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      refetch: refetchOnboardingStatus,
    });
    (useQueryClient as jest.Mock).mockReturnValue({
      setQueryData,
      invalidateQueries: jest.fn(),
    });
    (useMutation as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
    });
  });

  it("calls refetch after successful publish", async () => {
    const persistedHotel = { ...baseHotel, is_published: true, description: "Persisted description" };
    (useQuery as jest.Mock).mockReturnValue({
      data: baseHotel,
      isLoading: false,
    });
    (updateHotel as jest.Mock).mockResolvedValue(persistedHotel);

    render(<PublicPageSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => {
      expect(updateHotel).toHaveBeenCalledWith("hotel-123", { is_published: true });
      expect(refetchOnboardingStatus).toHaveBeenCalledTimes(1);
    });
    expect(setQueryData).toHaveBeenNthCalledWith(1, hotelKeys.byOwner("user-123"), { ...baseHotel, is_published: true });
    expect(setQueryData).toHaveBeenNthCalledWith(2, hotelKeys.byOwner("user-123"), persistedHotel);
  });

  it("waits for onboarding refetch before showing success toast", async () => {
    let resolveRefetch: (() => void) | undefined;
    (useQuery as jest.Mock).mockReturnValue({
      data: baseHotel,
      isLoading: false,
    });
    (updateHotel as jest.Mock).mockResolvedValue({ ...baseHotel, is_published: true });
    refetchOnboardingStatus.mockImplementationOnce(
      () => new Promise<void>((resolve) => {
        resolveRefetch = resolve;
      }),
    );

    render(<PublicPageSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => {
      expect(refetchOnboardingStatus).toHaveBeenCalledTimes(1);
    });
    expect(toastMock).not.toHaveBeenCalled();

    resolveRefetch?.();

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Página publicada!",
        description: "Sua página está visível para visitantes.",
      });
    });
  });

  it("calls refetch after successful unpublish", async () => {
    const persistedHotel = { ...baseHotel, is_published: false, description: "Persisted description" };
    (useQuery as jest.Mock).mockReturnValue({
      data: { ...baseHotel, is_published: true },
      isLoading: false,
    });
    (updateHotel as jest.Mock).mockResolvedValue(persistedHotel);

    render(<PublicPageSettings />);

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Despublicar" }));
    });

    const confirmButtons = screen.getAllByRole("button", { name: "Despublicar" });
    expect(confirmButtons.length).toBeGreaterThan(1);

    act(() => {
      fireEvent.click(confirmButtons[confirmButtons.length - 1]);
    });

    await waitFor(() => {
      expect(updateHotel).toHaveBeenCalledWith("hotel-123", { is_published: false });
      expect(refetchOnboardingStatus).toHaveBeenCalledTimes(1);
    });
    expect(setQueryData).toHaveBeenNthCalledWith(1, hotelKeys.byOwner("user-123"), { ...baseHotel, is_published: false });
    expect(setQueryData).toHaveBeenNthCalledWith(2, hotelKeys.byOwner("user-123"), persistedHotel);
  });

  it("does not call refetch when publish fails", async () => {
    (useQuery as jest.Mock).mockReturnValue({
      data: baseHotel,
      isLoading: false,
    });
    (updateHotel as jest.Mock).mockRejectedValue(new Error("failed"));

    render(<PublicPageSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => {
      expect(updateHotel).toHaveBeenCalledWith("hotel-123", { is_published: true });
    });

    expect(refetchOnboardingStatus).not.toHaveBeenCalled();
    expect(setQueryData).toHaveBeenNthCalledWith(1, hotelKeys.byOwner("user-123"), { ...baseHotel, is_published: true });
    expect(setQueryData).toHaveBeenNthCalledWith(2, hotelKeys.byOwner("user-123"), baseHotel);
  });

  it("does not call refetch when unpublish fails and rolls back optimistic state", async () => {
    const publishedHotel = { ...baseHotel, is_published: true };
    (useQuery as jest.Mock).mockReturnValue({
      data: publishedHotel,
      isLoading: false,
    });
    (updateHotel as jest.Mock).mockRejectedValue(new Error("failed"));

    render(<PublicPageSettings />);

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Despublicar" }));
    });

    const confirmButtons = screen.getAllByRole("button", { name: "Despublicar" });
    expect(confirmButtons.length).toBeGreaterThan(1);

    act(() => {
      fireEvent.click(confirmButtons[confirmButtons.length - 1]);
    });

    await waitFor(() => {
      expect(updateHotel).toHaveBeenCalledWith("hotel-123", { is_published: false });
    });

    expect(refetchOnboardingStatus).not.toHaveBeenCalled();
    expect(setQueryData).toHaveBeenNthCalledWith(1, hotelKeys.byOwner("user-123"), { ...publishedHotel, is_published: false });
    expect(setQueryData).toHaveBeenNthCalledWith(2, hotelKeys.byOwner("user-123"), publishedHotel);
  });

  it("keeps the persisted publish state when onboarding refetch fails after success", async () => {
    const persistedHotel = { ...baseHotel, is_published: true, description: "Persisted description" };
    (useQuery as jest.Mock).mockReturnValue({
      data: baseHotel,
      isLoading: false,
    });
    (updateHotel as jest.Mock).mockResolvedValue(persistedHotel);
    refetchOnboardingStatus.mockRejectedValueOnce(new Error("refresh failed"));

    render(<PublicPageSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => {
      expect(updateHotel).toHaveBeenCalledWith("hotel-123", { is_published: true });
      expect(refetchOnboardingStatus).toHaveBeenCalledTimes(1);
      expect(toastMock).toHaveBeenCalledWith({
        title: "Página publicada!",
        description: "Sua página está visível para visitantes.",
      });
    });

    expect(setQueryData).toHaveBeenCalledTimes(2);
    expect(setQueryData).toHaveBeenNthCalledWith(1, hotelKeys.byOwner("user-123"), { ...baseHotel, is_published: true });
    expect(setQueryData).toHaveBeenNthCalledWith(2, hotelKeys.byOwner("user-123"), persistedHotel);
  });
});
