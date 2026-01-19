import { Control, useWatch } from "react-hook-form";
import { PasswordStrength } from "@/components/ui/password-strength";

interface PasswordStrengthIndicatorProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
  name?: string;
}

export function PasswordStrengthIndicator({ control, name = "password" }: PasswordStrengthIndicatorProps) {
  const value = useWatch({
    control,
    name,
  });

  return <PasswordStrength password={value || ""} />;
}
