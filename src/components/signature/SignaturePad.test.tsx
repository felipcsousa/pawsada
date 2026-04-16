import { render, screen, fireEvent, act } from "@testing-library/react";
import React, { useRef } from "react";
import { SignaturePad, type SignaturePadHandle } from "./SignaturePad";

// Mock signature-utils to avoid canvas context issues
// isCanvasEmpty is mocked to return false AFTER drawing (simulating real behavior)
// exportCanvasAsDataUrl returns a mock data URL
jest.mock("./signature-utils", () => ({
  isCanvasEmpty: jest.fn(() => true),
  exportCanvasAsDataUrl: jest.fn(() => "data:image/png;base64,mock"),
  setupCanvasSize: jest.fn(),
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

describe("SignaturePad", () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders with placeholder text 'Assine aqui'", () => {
    render(<SignaturePad onChange={mockOnChange} />);

    expect(screen.getByText("Assine aqui")).toBeInTheDocument();
  });

  it("does not call onChange on initial render (canvas starts empty)", () => {
    render(<SignaturePad onChange={mockOnChange} />);

    // onChange is only called when user draws or clears, not on initial render
    expect(mockOnChange).not.toHaveBeenCalled();
  });

  it("clear button is present and disabled when there is no content", () => {
    render(<SignaturePad onChange={mockOnChange} />);

    const clearButton = screen.getByRole("button", { name: /limpar/i });
    expect(clearButton).toBeInTheDocument();
    expect(clearButton).toBeDisabled();
  });

  it("renders with correct height when height prop is provided", () => {
    render(<SignaturePad onChange={mockOnChange} height={300} />);

    // Find canvas by tag name
    const canvas = document.querySelector("canvas");
    expect(canvas).toBeInTheDocument();
    expect(canvas?.style.height).toBe("300px");
  });

  it("renders disabled state correctly", () => {
    render(<SignaturePad onChange={mockOnChange} disabled height={200} />);

    // Canvas should be present
    const canvas = document.querySelector("canvas");
    expect(canvas).toBeInTheDocument();

    // Clear button should be disabled when component is disabled
    const clearButton = screen.getByRole("button", { name: /limpar/i });
    expect(clearButton).toBeDisabled();
  });

  it("renders with custom className", () => {
    render(<SignaturePad onChange={mockOnChange} className="custom-class" />);

    // The className should be applied to the outer div
    const container = document.querySelector(".custom-class");
    expect(container).toBeInTheDocument();
  });

  it("clear button is disabled when there is no content", () => {
    render(<SignaturePad onChange={mockOnChange} />);

    const clearButton = screen.getByRole("button", { name: /limpar/i });
    expect(clearButton).toBeDisabled();
  });

  it("renders canvas element", () => {
    render(<SignaturePad onChange={mockOnChange} />);

    const canvas = document.querySelector("canvas");
    expect(canvas).toBeInTheDocument();
    expect(canvas?.tagName).toBe("CANVAS");
  });

  describe("imperative handle (regression)", () => {
    it("calling ref.current.clear() clears the canvas", async () => {
      // Spy on getContext before rendering
      const mockClearRect = jest.fn();
      const mockBeginPath = jest.fn();
      const mockMoveTo = jest.fn();
      const mockLineTo = jest.fn();
      const mockStroke = jest.fn();

      const mockContext = {
        clearRect: mockClearRect,
        beginPath: mockBeginPath,
        moveTo: mockMoveTo,
        lineTo: mockLineTo,
        stroke: mockStroke,
      };

      const getContextSpy = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockContext as unknown as CanvasRenderingContext2D);

      // Create a ref to access the imperative handle
      const ref = { current: null as SignaturePadHandle | null };

      function TestWrapper() {
        return <SignaturePad ref={ref} onChange={mockOnChange} />;
      }

      render(<TestWrapper />);

      // Get the canvas element
      const canvas = document.querySelector("canvas") as HTMLCanvasElement;
      expect(canvas).toBeInTheDocument();

      // Simulate drawing by triggering pointer events
      const boundingBox = canvas.getBoundingClientRect();
      const startX = boundingBox.left + 10;
      const startY = boundingBox.top + 10;

      // Trigger pointer down (starts drawing)
      await act(async () => {
        fireEvent.pointerDown(canvas, {
          clientX: startX,
          clientY: startY,
          button: 0,
        });
      });

      // Trigger pointer move (continues drawing)
      await act(async () => {
        fireEvent.pointerMove(canvas, {
          clientX: startX + 10,
          clientY: startY + 10,
        });
      });

      // Verify onChange was called with true (has content)
      expect(mockOnChange).toHaveBeenCalledWith(true);

      // Now call clear via imperative handle
      await act(async () => {
        ref.current?.clear();
      });

      // The bug was: ref.current.clear() was not exposed via useImperativeHandle
      // After fix: clear() should call ctx.clearRect() to clear the canvas
      expect(mockClearRect).toHaveBeenCalledWith(0, 0, canvas.width, canvas.height);

      getContextSpy.mockRestore();
    });

    it("ref.current.clear() calls onChange with false", async () => {
      // Spy on getContext before rendering
      const mockClearRect = jest.fn();

      const mockContext = {
        clearRect: mockClearRect,
        beginPath: jest.fn(),
        moveTo: jest.fn(),
        lineTo: jest.fn(),
        stroke: jest.fn(),
      };

      const getContextSpy = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockContext as unknown as CanvasRenderingContext2D);

      const ref = { current: null as SignaturePadHandle | null };

      function TestWrapper() {
        return <SignaturePad ref={ref} onChange={mockOnChange} />;
      }

      render(<TestWrapper />);

      // Call clear via imperative handle
      await act(async () => {
        ref.current?.clear();
      });

      // onChange should be called with false
      expect(mockOnChange).toHaveBeenCalledWith(false);

      getContextSpy.mockRestore();
    });
  });
});
