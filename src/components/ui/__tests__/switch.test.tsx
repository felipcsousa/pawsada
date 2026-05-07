import { render, screen } from "@testing-library/react";
import { Switch } from "../switch";

describe("Switch", () => {
    it("preserves original track geometry (h-6 w-11) without padding on the visual track", () => {
        render(<Switch />);

        const root = screen.getByRole("switch");
        const classes = root.className;

        expect(classes).toContain("h-6");
        expect(classes).toContain("w-11");
        expect(classes).not.toContain("p-2");
        expect(classes).not.toContain("p-2.5");
        expect(classes).not.toContain("p-3");
    });

    it("meets 44px mobile hit area via min dimensions without padding", () => {
        render(<Switch />);

        const root = screen.getByRole("switch");
        const classes = root.className;

        expect(classes).toContain("min-h-11");
        expect(classes).toContain("min-w-11");
    });
});
