import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";
import { SignatureCaptureSurface } from "./SignatureCaptureSurface";

// Track clear calls for regression test
const mockSignaturePadClear = jest.fn();

// Capture onChange callback from SignaturePad mock for testing
let capturedOnChange: ((hasSignature: boolean) => void) | undefined;

// Mock SignaturePad component with forwardRef to properly handle ref
jest.mock("@/components/signature/SignaturePad", () => {
  return {
    __esModule: true,
    SignaturePad: React.forwardRef(function SignaturePad(
      { onChange }: { onChange?: (hasSignature: boolean) => void },
      ref: React.ForwardedRef<{ clear: () => void; exportSignature: () => string }>
    ) {
      React.useEffect(() => {
        capturedOnChange = onChange;
      }, [onChange]);
      React.useImperativeHandle(ref, () => ({
        clear: () => mockSignaturePadClear(),
        exportSignature: () => "data:image/png;base64,mock",
      }));
      return <div data-testid="signature-pad-mock">SignaturePad</div>;
    }),
  };
});

// Mock useIsMobile hook
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

// Mock resize observer
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

describe("SignatureCaptureSurface", () => {
  const mockOnOpenChange = jest.fn();
  const mockOnSave = jest.fn();

  const defaultProps = {
    open: true,
    onOpenChange: mockOnOpenChange,
    signatureKind: "check_in" as const,
    signerName: "",
    onSave: mockOnSave,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockSignaturePadClear.mockClear();
    capturedOnChange = undefined;
  });

  it("renders with correct title for check_in", () => {
    render(<SignatureCaptureSurface {...defaultProps} signatureKind="check_in" />);

    expect(screen.getByText("Assinatura no check-in")).toBeInTheDocument();
  });

  it("renders with correct title for check_out", () => {
    render(<SignatureCaptureSurface {...defaultProps} signatureKind="check_out" />);

    expect(screen.getByText("Assinatura no check-out")).toBeInTheDocument();
  });

  it("shows consent text for check_in", () => {
    render(<SignatureCaptureSurface {...defaultProps} signatureKind="check_in" />);

    const consentText = screen.getByText(/Ao assinar, o responsável confirma a realização do check-in/i);
    expect(consentText).toBeInTheDocument();
  });

  it("shows consent text for check_out", () => {
    render(<SignatureCaptureSurface {...defaultProps} signatureKind="check_out" />);

    const consentText = screen.getByText(/Ao assinar, o responsável confirma a realização do check-out/i);
    expect(consentText).toBeInTheDocument();
  });

  it("save button is disabled when name is empty", () => {
    render(<SignatureCaptureSurface {...defaultProps} signerName="" />);

    const saveButton = screen.getByRole("button", { name: /salvar assinatura/i });
    expect(saveButton).toBeDisabled();
  });

  it("save button is disabled when name is only whitespace", () => {
    render(<SignatureCaptureSurface {...defaultProps} signerName="   " />);

    const saveButton = screen.getByRole("button", { name: /salvar assinatura/i });
    expect(saveButton).toBeDisabled();
  });

  it("cancel button calls onOpenChange(false)", () => {
    render(<SignatureCaptureSurface {...defaultProps} />);

    const cancelButton = screen.getByRole("button", { name: /cancelar/i });
    fireEvent.click(cancelButton);

    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it("renders the SignaturePad component", () => {
    render(<SignatureCaptureSurface {...defaultProps} />);

    expect(screen.getByTestId("signature-pad-mock")).toBeInTheDocument();
  });

  it("renders with name input pre-filled when signerName is provided", () => {
    render(<SignatureCaptureSurface {...defaultProps} signerName="John Doe" />);

    const nameInput = screen.getByPlaceholderText("Nome completo") as HTMLInputElement;
    expect(nameInput.value).toBe("John Doe");
  });

  it("renders dialog on desktop", () => {
    render(<SignatureCaptureSurface {...defaultProps} />);

    // On desktop (useIsMobile mocked to false), it should render Dialog
    // We can check that the dialog content is present
    expect(screen.getByText("Assinatura no check-in")).toBeInTheDocument();
  });

  it("renders description text for check_in", () => {
    render(<SignatureCaptureSurface {...defaultProps} signatureKind="check_in" />);

    expect(screen.getByText(/Registre a assinatura do responsavel ao confirmar o check-in/i)).toBeInTheDocument();
  });

  it("renders description text for check_out", () => {
    render(<SignatureCaptureSurface {...defaultProps} signatureKind="check_out" />);

    expect(screen.getByText(/Registre a assinatura do responsavel ao confirmar o check-out/i)).toBeInTheDocument();
  });

  describe("save button enablement tied to signature state", () => {
    it("save button is disabled when signature is present but name is empty", async () => {
      render(<SignatureCaptureSurface {...defaultProps} signerName="" />);

      // Simulate SignaturePad detecting content
      await act(async () => {
        capturedOnChange?.(true);
      });

      const saveButton = screen.getByRole("button", { name: /salvar assinatura/i });
      // Still disabled because name is empty
      expect(saveButton).toBeDisabled();
    });

    it("save button is disabled when name is present but no signature", () => {
      render(<SignatureCaptureSurface {...defaultProps} signerName="John" />);

      const saveButton = screen.getByRole("button", { name: /salvar assinatura/i });
      // Disabled because no signature yet (capturedOnChange never called)
      expect(saveButton).toBeDisabled();
    });

    it("save button enables when both name and signature are present", async () => {
      render(<SignatureCaptureSurface {...defaultProps} signerName="John" />);

      const saveButton = screen.getByRole("button", { name: /salvar assinatura/i });
      expect(saveButton).toBeDisabled();

      // Simulate SignaturePad detecting content (e.g., user drew on canvas)
      await act(async () => {
        capturedOnChange?.(true);
      });

      expect(saveButton).not.toBeDisabled();
    });

    it("save button disables when signature is cleared after being present", async () => {
      render(<SignatureCaptureSurface {...defaultProps} signerName="John" />);

      // First, enable the save button
      await act(async () => {
        capturedOnChange?.(true);
      });

      const saveButton = screen.getByRole("button", { name: /salvar assinatura/i });
      expect(saveButton).not.toBeDisabled();

      // Now clear the signature
      await act(async () => {
        capturedOnChange?.(false);
      });

      expect(saveButton).toBeDisabled();
    });
  });

  describe("parent-driven close (regression)", () => {
    it("calls padRef.current.clear() when open changes from true to false", async () => {
      const { rerender } = render(<SignatureCaptureSurface {...defaultProps} open={true} />);

      // Verify component is open
      expect(screen.getByText("Assinatura no check-in")).toBeInTheDocument();

      // Simulate parent-driven close by changing open prop to false
      await act(async () => {
        rerender(<SignatureCaptureSurface {...defaultProps} open={false} />);
      });

      // The bug was: parent-driven close did NOT call clear() on the SignaturePad ref
      // After fix: clear() should be called to reset the signature pad state
      expect(mockSignaturePadClear).toHaveBeenCalledTimes(1);
    });
  });
});
