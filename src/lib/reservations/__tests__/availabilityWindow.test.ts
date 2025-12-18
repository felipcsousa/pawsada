import { getAvailabilityWindow, DEFAULT_CAPACITY_HORIZON_DAYS } from "../availabilityWindow";
import { format, addDays } from "date-fns";

describe("availabilityWindow", () => {
    it("returns a window starting today by default", () => {
        const { startIso, endIso } = getAvailabilityWindow();
        const today = format(new Date(), "yyyy-MM-dd");
        const expectedEnd = format(addDays(new Date(), DEFAULT_CAPACITY_HORIZON_DAYS), "yyyy-MM-dd");

        expect(startIso).toBe(today);
        expect(endIso).toBe(expectedEnd);
    });

    it("returns a window starting at a reference date", () => {
        const reference = new Date("2023-12-01T12:00:00Z");
        const { startIso, endIso } = getAvailabilityWindow({ referenceDate: reference });

        // Note: We use the local date because the implementation uses local date
        const expectedStart = format(reference, "yyyy-MM-dd");
        const expectedEnd = format(addDays(reference, DEFAULT_CAPACITY_HORIZON_DAYS), "yyyy-MM-dd");

        expect(startIso).toBe(expectedStart);
        expect(endIso).toBe(expectedEnd);
    });

    it("respects custom duration", () => {
        const { startIso, endIso } = getAvailabilityWindow({ durationDays: 10 });
        const today = new Date();
        const expectedEnd = format(addDays(today, 10), "yyyy-MM-dd");

        expect(endIso).toBe(expectedEnd);
    });
});
