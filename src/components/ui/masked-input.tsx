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

const INPUT_MODES: Record<string, React.InputHTMLAttributes<HTMLInputElement>["inputMode"]> = {
  cep: "numeric",
  phone: "tel",
  uf: "text",
};

const EXTRA_PROPS: Record<string, Partial<React.InputHTMLAttributes<HTMLInputElement>>> = {
  uf: { autoCapitalize: "characters", maxLength: 2 },
};

const PLACEHOLDERS: Record<string, string> = {
  cep: "00000-000",
  phone: "(11) 99999-9999",
  uf: "SP",
};

function extractChars(value: string, mask: string): string {
  if (mask === "uf") return value.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return value.replace(/\D/g, "");
}

function applyMask(chars: string, mask: string): string {
  const pattern = MASK_PATTERNS[mask];
  if (!pattern) return chars;

  let result = "";
  let charIndex = 0;

  for (const token of pattern) {
    if (charIndex >= chars.length) break;
    if (typeof token === "string") {
      result += token;
    } else {
      result += chars[charIndex];
      charIndex++;
    }
  }

  return result;
}

function maskValue(value: string, mask: string): string {
  const chars = extractChars(value, mask);
  return applyMask(chars, mask);
}

const MaskedInput = React.forwardRef<HTMLInputElement, MaskedInputProps>(
  ({ className, mask, onChange, value, defaultValue, ...props }, ref) => {
    const isControlled = value !== undefined;

    const [internalValue, setInternalValue] = React.useState(() => {
      const raw = defaultValue != null ? String(defaultValue) : "";
      return raw ? maskValue(raw, mask) : "";
    });

    // Sync internal state when uncontrolled defaultValue changes across re-renders
    // (e.g., react-hook-form reset() or remount with new defaults)
    const prevDefaultValueRef = React.useRef(defaultValue);
    React.useEffect(() => {
      if (!isControlled && prevDefaultValueRef.current !== defaultValue) {
        prevDefaultValueRef.current = defaultValue;
        const raw = defaultValue != null ? String(defaultValue) : "";
        setInternalValue(raw ? maskValue(raw, mask) : "");
      }
    }, [defaultValue, isControlled, mask]);

    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const callbackRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const displayValue = isControlled
      ? value
        ? maskValue(String(value), mask)
        : ""
      : internalValue;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const masked = maskValue(e.target.value, mask);

      if (!isControlled) {
        setInternalValue(masked);
      }

      if (onChange) {
        const syntheticEvent = {
          ...e,
          target: { ...e.target, value: masked },
        } as React.ChangeEvent<HTMLInputElement>;
        onChange(syntheticEvent);
      }
    };

    const extraProps = EXTRA_PROPS[mask] ?? {};

    return (
      <input
        ref={callbackRef}
        value={displayValue}
        onChange={handleChange}
        inputMode={INPUT_MODES[mask]}
        placeholder={props.placeholder ?? PLACEHOLDERS[mask]}
        className={cn(
          "flex h-11 md:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          mask === "uf" && "uppercase",
          className
        )}
        {...extraProps}
        {...props}
      />
    );
  }
);

MaskedInput.displayName = "MaskedInput";

export { MaskedInput, maskValue };
