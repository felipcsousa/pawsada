import { getWingModeSummary, type HotelWingModeSummary } from "@/domains/wings/modeSummary";

describe("getWingModeSummary", () => {
  it('returns "all_managed" when all wings have capacity_control=true', () => {
    const wings = [
      { capacity_control: true },
      { capacity_control: true },
    ];
    expect(getWingModeSummary(wings)).toBe("all_managed");
  });

  it('returns "all_simplified" when all wings have capacity_control=false', () => {
    const wings = [
      { capacity_control: false },
      { capacity_control: false },
    ];
    expect(getWingModeSummary(wings)).toBe("all_simplified");
  });

  it('returns "mixed" when wings have mixed capacity_control values', () => {
    const wings = [
      { capacity_control: true },
      { capacity_control: false },
    ];
    expect(getWingModeSummary(wings)).toBe("mixed");
  });

  it('returns "mixed" for empty wings array', () => {
    expect(getWingModeSummary([])).toBe("mixed");
  });
});
