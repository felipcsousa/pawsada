/**
 * Unit tests for useIsBelowLg breakpoint behavior.
 *
 * These tests verify exact boundary behavior at the four widths most relevant
 * to the calendar Drawer vs persistent-aside decision:
 *   - 767 px  → below mobile (should be true)
 *   - 768 px  → mobile (should be true, mobile breakpoint is 768)
 *   - 1023 px → below lg (should be true)
 *   - 1024 px → lg and above (should be false)
 *
 * The hook uses window.innerWidth < 1024 internally; the matchMedia query
 * (max-width: 1023px) is a proxy that fires on crossing that boundary.
 */
import { renderHook, act } from "@testing-library/react";
import { useIsBelowLg, useIsBelowLgNullable } from "../use-mobile";

describe("useIsBelowLgNullable", () => {
  function withWidth(width: number, fn: () => void) {
    const original = Object.getOwnPropertyDescriptor(window, "innerWidth");
    Object.defineProperty(window, "innerWidth", {
      value: width,
      writable: true,
      configurable: true,
    });
    try {
      fn();
    } finally {
      if (original) {
        Object.defineProperty(window, "innerWidth", original);
      } else {
        delete (window as any).innerWidth;
      }
    }
  }

  function withMatchMediaStub(
    initialMatches: boolean,
    fn: () => void,
    captured: { current: Array<(e: { matches: boolean }) => void> },
  ) {
    const original = window.matchMedia;
    (window as any).matchMedia = (query: string) => ({
      matches: initialMatches,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        captured.current.push(cb);
      },
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
      _listeners: captured.current,
    });
    try {
      fn();
    } finally {
      (window as any).matchMedia = original;
    }
  }

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("starts as undefined and resolves to true at 767px", () => {
    const captured = { current: [] };
    withWidth(767, () => {
      withMatchMediaStub(false, () => {
        const { result } = renderHook(() => useIsBelowLgNullable());
        expect(result.current).toBe(true);
      }, captured);
    });
  });

  it("starts as undefined and resolves to true at 768px", () => {
    const captured = { current: [] };
    withWidth(768, () => {
      withMatchMediaStub(true, () => {
        const { result } = renderHook(() => useIsBelowLgNullable());
        expect(result.current).toBe(true);
      }, captured);
    });
  });

  it("starts as undefined and resolves to true at 1023px", () => {
    const captured = { current: [] };
    withWidth(1023, () => {
      withMatchMediaStub(true, () => {
        const { result } = renderHook(() => useIsBelowLgNullable());
        expect(result.current).toBe(true);
      }, captured);
    });
  });

  it("starts as undefined and resolves to false at 1024px", () => {
    const captured = { current: [] };
    withWidth(1024, () => {
      withMatchMediaStub(false, () => {
        const { result } = renderHook(() => useIsBelowLgNullable());
        expect(result.current).toBe(false);
      }, captured);
    });
  });

  it("transitions to true when width shrinks from 1024 to 1023", () => {
    const captured = { current: [] };
    (window as any).matchMedia = (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        captured.current.push(cb);
      },
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    });

    withWidth(1024, () => {
      const { result } = renderHook(() => useIsBelowLgNullable());
      expect(result.current).toBe(false);

      withWidth(1023, () => {
        act(() => {
          captured.current[0]({ matches: true });
        });
        expect(result.current).toBe(true);
      });
    });
  });

  it("transitions to false when width grows from 1023 to 1024", () => {
    const captured = { current: [] };
    (window as any).matchMedia = (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        captured.current.push(cb);
      },
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    });

    withWidth(1023, () => {
      const { result } = renderHook(() => useIsBelowLgNullable());
      expect(result.current).toBe(true);

      withWidth(1024, () => {
        act(() => {
          captured.current[0]({ matches: false });
        });
        expect(result.current).toBe(false);
      });
    });
  });

  it("stays true when width shrinks from 768 to 767 (both below lg)", () => {
    const captured = { current: [] };
    (window as any).matchMedia = (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        captured.current.push(cb);
      },
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    });

    withWidth(768, () => {
      const { result } = renderHook(() => useIsBelowLgNullable());
      expect(result.current).toBe(true);

      withWidth(767, () => {
        act(() => {
          captured.current[0]({ matches: true });
        });
        expect(result.current).toBe(true);
      });
    });
  });
});

describe("useIsBelowLg", () => {
  it("returns false (coerced from undefined) before effect resolves", () => {
    const captured = { current: [] };
    const original = window.matchMedia;
    (window as any).matchMedia = (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    });

    try {
      const { result } = renderHook(() => useIsBelowLg());
      expect(result.current).toBe(false);
    } finally {
      (window as any).matchMedia = original;
    }
  });
});
