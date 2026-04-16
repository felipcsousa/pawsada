import { describe, it, expect, beforeEach } from "@jest/globals";
import {
  isCanvasEmpty,
  exportCanvasAsDataUrl,
  setupCanvasSize,
} from "./signature-utils";

describe("signature-utils", () => {
  beforeEach(() => {
    // Reset devicePixelRatio before each test
    Object.defineProperty(window, "devicePixelRatio", {
      value: 2,
      writable: true,
      configurable: true,
    });
  });

  describe("isCanvasEmpty", () => {
    it("returns true when canvas context is null", () => {
      const canvas = {
        width: 100,
        height: 100,
        getContext: () => null,
      } as unknown as HTMLCanvasElement;

      expect(isCanvasEmpty(canvas)).toBe(true);
    });

    it("returns true for empty canvas (all transparent pixels)", () => {
      const emptyPixels = new Uint32Array(100 * 100); // All zeros (transparent)
      const canvas = {
        width: 100,
        height: 100,
        getContext: () => ({
          getImageData: () => ({ data: { buffer: emptyPixels.buffer } }),
        }),
      } as unknown as HTMLCanvasElement;

      expect(isCanvasEmpty(canvas)).toBe(true);
    });

    it("returns false when canvas has drawn pixels", () => {
      const pixels = new Uint32Array(100 * 100);
      pixels[50] = 0xff000000; // Set one pixel to non-zero (black with alpha)
      const canvas = {
        width: 100,
        height: 100,
        getContext: () => ({
          getImageData: () => ({ data: { buffer: pixels.buffer } }),
        }),
      } as unknown as HTMLCanvasElement;

      expect(isCanvasEmpty(canvas)).toBe(false);
    });
  });

  describe("exportCanvasAsDataUrl", () => {
    it("returns data URL string starting with data:image/png", () => {
      const canvas = {
        width: 100,
        height: 100,
        toDataURL: () => "data:image/png;base64,abc123",
      } as unknown as HTMLCanvasElement;

      const result = exportCanvasAsDataUrl(canvas);

      expect(result).toBe("data:image/png;base64,abc123");
      expect(result.startsWith("data:image/png")).toBe(true);
    });

    it("calls canvas.toDataURL with image/png format", () => {
      const toDataURL = jest.fn(() => "data:image/png;base64,xyz");
      const canvas = {
        width: 100,
        height: 100,
        toDataURL,
      } as unknown as HTMLCanvasElement;

      exportCanvasAsDataUrl(canvas);

      expect(toDataURL).toHaveBeenCalledWith("image/png");
    });
  });

  describe("setupCanvasSize", () => {
    it("sets canvas width and height accounting for devicePixelRatio", () => {
      const canvas = {
        width: 0,
        height: 0,
        style: { width: "", height: "" },
        getContext: () => ({
          scale: jest.fn(),
        }),
      } as unknown as HTMLCanvasElement;

      setupCanvasSize(canvas, 100, 200);

      expect(canvas.width).toBe(200); // 100 * 2 (dpr)
      expect(canvas.height).toBe(400); // 200 * 2 (dpr)
    });

    it("sets canvas style width and height as CSS pixels", () => {
      const canvas = {
        width: 0,
        height: 0,
        style: { width: "", height: "" },
        getContext: () => ({
          scale: jest.fn(),
        }),
      } as unknown as HTMLCanvasElement;

      setupCanvasSize(canvas, 100, 200);

      expect(canvas.style.width).toBe("100px");
      expect(canvas.style.height).toBe("200px");
    });

    it("scales the canvas context when context is available", () => {
      const mockScale = jest.fn();
      const canvas = {
        width: 0,
        height: 0,
        style: { width: "", height: "" },
        getContext: () => ({
          scale: mockScale,
        }),
      } as unknown as HTMLCanvasElement;

      setupCanvasSize(canvas, 100, 100);

      expect(mockScale).toHaveBeenCalledWith(2, 2);
    });

    it("handles null context gracefully", () => {
      const canvas = {
        width: 0,
        height: 0,
        style: { width: "", height: "" },
        getContext: () => null,
      } as unknown as HTMLCanvasElement;

      // Should not throw
      expect(() => setupCanvasSize(canvas, 100, 100)).not.toThrow();
      expect(canvas.width).toBe(200); // Still sets width even without context
    });

    it("uses devicePixelRatio of 1 when window.devicePixelRatio is not defined", () => {
      // Temporarily remove devicePixelRatio
      const originalDpr = (window as Window & { devicePixelRatio?: number }).devicePixelRatio;
      delete (window as Window & { devicePixelRatio?: number }).devicePixelRatio;

      const canvas = {
        width: 0,
        height: 0,
        style: { width: "", height: "" },
        getContext: () => ({
          scale: jest.fn(),
        }),
      } as unknown as HTMLCanvasElement;

      setupCanvasSize(canvas, 100, 100);

      expect(canvas.width).toBe(100); // dpr = 1
      expect(canvas.height).toBe(100);

      // Restore
      Object.defineProperty(window, "devicePixelRatio", {
        value: originalDpr,
        writable: true,
      });
    });
  });
});
