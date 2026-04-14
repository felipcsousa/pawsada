import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MaskedInput } from "../masked-input";

describe("MaskedInput", () => {
  describe("CEP mask", () => {
    it("applies CEP mask on typing", async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<MaskedInput mask="cep" onChange={onChange} />);

      const input = screen.getByRole("textbox");
      await user.type(input, "12345678");

      expect(input).toHaveValue("12345-678");
    });

    it("calls onChange with masked value", async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<MaskedInput mask="cep" onChange={onChange} />);

      const input = screen.getByRole("textbox");
      await user.type(input, "1");

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          target: expect.objectContaining({ value: "1" }),
        })
      );
    });

    it("strips non-digits", async () => {
      const user = userEvent.setup();
      render(<MaskedInput mask="cep" />);

      const input = screen.getByRole("textbox");
      await user.type(input, "12abc345");

      expect(input).toHaveValue("12345");
    });

    it("displays controlled value masked", () => {
      render(<MaskedInput mask="cep" value="12345678" onChange={() => {}} />);
      expect(screen.getByRole("textbox")).toHaveValue("12345-678");
    });

    it("uses numeric inputMode", () => {
      render(<MaskedInput mask="cep" />);
      expect(screen.getByRole("textbox")).toHaveAttribute("inputmode", "numeric");
    });
  });

  describe("Phone mask", () => {
    it("applies phone mask on typing", async () => {
      const user = userEvent.setup();
      render(<MaskedInput mask="phone" />);

      const input = screen.getByRole("textbox");
      await user.type(input, "11999887766");

      expect(input).toHaveValue("(11) 99988-7766");
    });

    it("uses tel inputMode", () => {
      render(<MaskedInput mask="phone" />);
      expect(screen.getByRole("textbox")).toHaveAttribute("inputmode", "tel");
    });
  });

  describe("UF mask", () => {
    it("accepts and uppercases letters", async () => {
      const user = userEvent.setup();
      render(<MaskedInput mask="uf" />);

      const input = screen.getByRole("textbox");
      await user.type(input, "sp");

      expect(input).toHaveValue("SP");
    });

    it("strips digits from UF input", async () => {
      const user = userEvent.setup();
      render(<MaskedInput mask="uf" />);

      const input = screen.getByRole("textbox");
      await user.type(input, "s1p2");

      expect(input).toHaveValue("SP");
    });

    it("limits to 2 characters", async () => {
      const user = userEvent.setup();
      render(<MaskedInput mask="uf" />);

      const input = screen.getByRole("textbox");
      await user.type(input, "SPX");

      expect(input).toHaveValue("SP");
    });

    it("displays controlled value masked for UF", () => {
      render(<MaskedInput mask="uf" value="sp" onChange={() => {}} />);
      expect(screen.getByRole("textbox")).toHaveValue("SP");
    });

    it("uses text inputMode and autoCapitalize", () => {
      render(<MaskedInput mask="uf" />);
      const input = screen.getByRole("textbox");
      expect(input).toHaveAttribute("inputmode", "text");
      expect(input).toHaveAttribute("autocapitalize", "characters");
    });
  });

  describe("Uncontrolled mode", () => {
    it("uses defaultValue and allows typing", async () => {
      const user = userEvent.setup();
      render(<MaskedInput mask="cep" defaultValue="12345" />);

      const input = screen.getByRole("textbox");
      expect(input).toHaveValue("12345");

      await user.type(input, "678");
      expect(input).toHaveValue("12345-678");
    });
  });

  describe("Edge cases", () => {
    it("handles empty value gracefully", () => {
      render(<MaskedInput mask="cep" value="" onChange={() => {}} />);
      expect(screen.getByRole("textbox")).toHaveValue("");
    });

    it("handles undefined value gracefully", () => {
      render(<MaskedInput mask="cep" value={undefined} onChange={() => {}} />);
      expect(screen.getByRole("textbox")).toHaveValue("");
    });

    it("uses default placeholders per mask type", () => {
      const { rerender } = render(<MaskedInput mask="cep" />);
      expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "00000-000");

      rerender(<MaskedInput mask="phone" />);
      expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "(11) 99999-9999");

      rerender(<MaskedInput mask="uf" />);
      expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "SP");
    });
  });
});
