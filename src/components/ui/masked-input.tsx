import * as React from "react";
import { cn } from "@/lib/utils";

interface MaskedInputProps extends Omit<React.ComponentProps<"input">, "mask"> {
  mask: "cep" | "phone" | "uf";
}

const MASK_PATTERNS: Record<string, (string | RegExp)[]> = {
  cep: [/\d/, /\d/, /\d/, /\d/, /\d/, "-", /\d/, /\d/, /\d/],
  phone: [
    "(",
    /\d/,
    /\d/,
    ")",
    " ",
    /\d/,
    /\d/,
    /\d/,
    /\d/,
    /\d/,
    "-",
    /\d/,
    /\d/,
    /\d/,
    /\d/,
  ],
  uf: [/[a-zA-Z]/, /[a-zA-Z]/],
};

const PLACEHOLDERS: Record<string, string> = {
  cep: "00000-000",
  phone: "(11) 99999-9999",
  uf: "SP",
};

function applyMask(value: string, mask: string): string {
  const pattern = MASK_PATTERNS[mask];
  if (!pattern) return value;

  const digits = value.replace(/\D/g, "");
  let result = "";
  let digitIndex = 0;

  for (const token of pattern) {
    if (digitIndex >= digits.length) break;
    if (typeof token === "string") {
      result += token;
    } else {
      result += digits[digitIndex];
      digitIndex++;
    }
  }

  return result;
}

function getRawValue(value: string, mask: string): string {
  if (mask === "uf") return value.toUpperCase();
  return value.replace(/\D/g, "");
}

const MaskedInput = React.forwardRef<HTMLInputElement, MaskedInputProps>(
  ({ className, mask, onChange, value, ...props }, ref) => {
    const internalRef = React.useRef<HTMLInputElement | null>(null);
    const callbackRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        internalRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const [cursorPos, setCursorPos] = React.useState<number | null>(null);

    React.useLayoutEffect(() => {
      if (cursorPos !== null && internalRef.current) {
        internalRef.current.setSelectionRange(cursorPos, cursorPos);
      }
    }, [cursorPos]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target;
      const rawBefore = getRawValue(
        input.value.slice(0, input.selectionStart ?? 0),
        mask
      );
      const masked = applyMask(getRawValue(input.value, mask), mask);

      setCursorPos(null);

      const syntheticEvent = {
        ...e,
        target: { ...e.target, value: masked },
      } as React.ChangeEvent<HTMLInputElement>;

      if (onChange) {
        onChange(syntheticEvent);
      }

      requestAnimationFrame(() => {
        const newRaw = applyMask(getRawValue(input.value, mask), mask);
        let newPos = 0;
        let rawCount = 0;
        for (const token of MASK_PATTERNS[mask] ?? []) {
          if (rawCount >= rawBefore.length) break;
          if (typeof token !== "string") rawCount++;
          newPos++;
        }
        const clamped = Math.min(newPos, masked.length);
        setCursorPos(clamped);
      });
    };

    const displayValue =
      value !== undefined && value !== ""
        ? applyMask(getRawValue(String(value), mask), mask)
        : "";

    return (
      <input
        ref={callbackRef}
        value={displayValue}
        onChange={handleChange}
        placeholder={props.placeholder ?? PLACEHOLDERS[mask]}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          mask === "uf" && "uppercase",
          className
        )}
        {...props}
      />
    );
  }
);

MaskedInput.displayName = "MaskedInput";

export { MaskedInput };
