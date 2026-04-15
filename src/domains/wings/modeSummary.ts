export type HotelWingModeSummary = "all_managed" | "all_simplified" | "mixed";

export function getWingModeSummary(
  wings: Array<{ capacity_control: boolean }>,
): HotelWingModeSummary {
  if (wings.length === 0) return "mixed";
  const managedCount = wings.filter((w) => w.capacity_control).length;
  if (managedCount === wings.length) return "all_managed";
  if (managedCount === 0) return "all_simplified";
  return "mixed";
}
