import { renderHook, act } from "@testing-library/react";
import { useLogout } from "../useLogout";

const mockSignOut = jest.fn();
const mockPush = jest.fn();
const mockToast = jest.fn();

jest.mock("@/domains/platform/auth", () => ({
  signOut: () => mockSignOut(),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));
jest.mock("@/lib/appDomain", () => ({
  navigateToApp: (_path: string, opts: { navigate: (path: string) => void }) => opts.navigate(_path),
}));

describe("useLogout clears localStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    mockSignOut.mockResolvedValue(undefined);
    mockToast.mockReturnValue({});
  });

  it("removes all onboarding-storage keys from localStorage on logout", async () => {
    localStorage.setItem("onboarding-storage:user-1", JSON.stringify({ step1Data: "sensitive" }));
    localStorage.setItem("onboarding-storage:user-2", JSON.stringify({ step1Data: "more" }));
    localStorage.setItem("unrelated-key", "keep-me");

    const { result } = renderHook(() => useLogout());
    await act(async () => {
      await result.current.handleLogout();
    });

    expect(localStorage.getItem("onboarding-storage:user-1")).toBeNull();
    expect(localStorage.getItem("onboarding-storage:user-2")).toBeNull();
    expect(localStorage.getItem("unrelated-key")).toBe("keep-me");
  });

  it("removes onboarding-modal-dismissed keys on logout", async () => {
    localStorage.setItem("onboarding-modal-dismissed:user-1", "dismissed");

    const { result } = renderHook(() => useLogout());
    await act(async () => {
      await result.current.handleLogout();
    });

    expect(localStorage.getItem("onboarding-modal-dismissed:user-1")).toBeNull();
  });
});
