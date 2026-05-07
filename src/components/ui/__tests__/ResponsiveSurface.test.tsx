import { render, screen } from "@testing-library/react";
import React from "react";
import { ResponsiveSurface } from "../responsive-surface";

// ── mocks ─────────────────────────────────────────────────────────────────────

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: jest.fn(),
}));

const { useIsMobile } = jest.requireMock("@/hooks/use-mobile");

// ── helpers ───────────────────────────────────────────────────────────────────

function renderSurface(props: {
  open?: boolean;
  footer?: React.ReactNode;
  desktopVariant?: "dialog" | "sheet";
}) {
  return render(
    <ResponsiveSurface
      open={props.open ?? true}
      onOpenChange={() => undefined}
      title="Test surface"
      footer={props.footer ?? <button data-testid="footer-btn">Footer button</button>}
      desktopVariant={props.desktopVariant}
    >
      <div>Content</div>
    </ResponsiveSurface>,
  );
}

// ── tests ──────────────────────────────────────────────────────────────────────

describe("ResponsiveSurface – desktopVariant sheet footer rendering", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useIsMobile as unknown as jest.Mock).mockReturnValue(false);
  });

  /**
   * Finding 1: ResponsiveSurface accepts `footer` prop but the implementation
   * ignores `desktopVariant` — it always renders Dialog on desktop, never Sheet.
   * When `desktopVariant="sheet"` is passed we expect Sheet + SheetFooter,
   * but current code renders Dialog + DialogFooter.
   */
  it("renders SheetFooter when desktopVariant is sheet", () => {
    renderSurface({ desktopVariant: "sheet" });

    expect(screen.getByTestId("footer-btn")).toBeInTheDocument();
    // SheetContent renders an overlay with data-side attribute; Dialog does not.
    // If desktopVariant is ignored and Dialog is rendered, this attribute will be absent.
    expect(document.body.innerHTML).toContain("data-side=");
  });

  it("renders footer for dialog variant (baseline)", () => {
    renderSurface({ desktopVariant: "dialog" });

    expect(screen.getByTestId("footer-btn")).toBeInTheDocument();
  });
});

describe("ResponsiveSurface – mobile drawer path", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useIsMobile as unknown as jest.Mock).mockReturnValue(true);
  });

  /**
   * Finding 2: No existing regression test asserts that ResponsiveSurface
   * renders DrawerContent + DrawerFooter when on mobile. Without this,
   * regressions that silently break mobile footer rendering go undetected.
   */
  it("renders DrawerContent with footer when on mobile", () => {
    renderSurface({ footer: <button data-testid="mobile-footer-btn">Mobile footer</button> });

    expect(screen.getByTestId("mobile-footer-btn")).toBeInTheDocument();
    expect(screen.queryByText("Content")).toBeInTheDocument();
  });

  it("renders DrawerContent (not Dialog) on mobile", () => {
    renderSurface({});

    // Radix Drawer (vaul) adds data-vaul-drawer attribute to the drawer container.
    expect(document.body.innerHTML).toContain("data-vaul-drawer");
    expect(screen.getByTestId("footer-btn")).toBeInTheDocument();
  });

  it("mobile footer is wrapped in DrawerFooter element", () => {
    renderSurface({ footer: <button data-testid="mobile-nested-footer">Nested footer</button> });

    expect(screen.getByTestId("mobile-nested-footer")).toBeInTheDocument();
    // DrawerFooter applies mt-auto class to the footer wrapper.
    expect(document.body.innerHTML).toContain("mt-auto");
  });

  it("renders footer on mobile when desktopVariant is sheet", () => {
    renderSurface({
      desktopVariant: "sheet",
      footer: <button data-testid="mobile-sheet-footer">Sheet mobile footer</button>,
    });

    expect(screen.getByTestId("mobile-sheet-footer")).toBeInTheDocument();
    expect(document.body.innerHTML).toContain("mt-auto");
  });
});