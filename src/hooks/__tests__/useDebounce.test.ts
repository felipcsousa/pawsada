import { renderHook, act } from "@testing-library/react";
import { useDebounce } from "../useDebounce";

describe("useDebounce", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("should return the initial value immediately", () => {
        const { result } = renderHook(() => useDebounce("initial", 500));
        expect(result.current).toBe("initial");
    });

    it("should debounce the value update", () => {
        const { result, rerender } = renderHook(
            ({ value, delay }) => useDebounce(value, delay),
            { initialProps: { value: "initial", delay: 500 } }
        );

        expect(result.current).toBe("initial");

        // Update value
        rerender({ value: "updated", delay: 500 });

        // Should still be initial
        expect(result.current).toBe("initial");

        // Advance time by 200ms
        act(() => {
            jest.advanceTimersByTime(200);
        });
        expect(result.current).toBe("initial");

        // Advance time by remaining 300ms
        act(() => {
            jest.advanceTimersByTime(300);
        });
        expect(result.current).toBe("updated");
    });

    it("should reset timer if value changes within delay", () => {
        const { result, rerender } = renderHook(
            ({ value, delay }) => useDebounce(value, delay),
            { initialProps: { value: "initial", delay: 500 } }
        );

        // Update value to 'update1'
        rerender({ value: "update1", delay: 500 });

        // Advance 200ms
        act(() => {
            jest.advanceTimersByTime(200);
        });
        expect(result.current).toBe("initial");

        // Update value to 'update2' before timeout
        rerender({ value: "update2", delay: 500 });

        // Advance 400ms (total 600ms from start, but only 400ms from last update)
        act(() => {
            jest.advanceTimersByTime(400);
        });
        // Should still be initial because the timer restarted
        expect(result.current).toBe("initial");

        // Advance another 100ms (total 500ms from last update)
        act(() => {
            jest.advanceTimersByTime(100);
        });
        expect(result.current).toBe("update2");
    });
});
