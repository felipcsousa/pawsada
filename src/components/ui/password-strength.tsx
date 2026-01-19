import { useMemo } from "react";

interface PasswordStrengthProps {
  password: string;
}

export const PasswordStrength = ({ password }: PasswordStrengthProps) => {
  const strength = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "" };

    let score = 0;
    
    // Length check
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    
    // Complexity checks
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    const levels = [
      { score: 0, label: "", color: "" },
      { score: 1, label: "Muito fraca", color: "bg-red-500" },
      { score: 2, label: "Fraca", color: "bg-orange-500" },
      { score: 3, label: "Média", color: "bg-yellow-500" },
      { score: 4, label: "Forte", color: "bg-lime-500" },
      { score: 5, label: "Muito forte", color: "bg-green-500" },
    ];

    return levels[score];
  }, [password]);

  if (!password) return null;

  return (
    <div className="space-y-2">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((bar) => (
          <div
            key={bar}
            className={`h-1 flex-1 rounded-full transition-all ${
              bar <= strength.score ? strength.color : "bg-ink-100"
            }`}
          />
        ))}
      </div>
      {strength.label && (
        <p
          className="text-xs text-ink-300"
          aria-live="polite"
          aria-atomic="true"
        >
          Força da senha: <span className="font-medium">{strength.label}</span>
        </p>
      )}
    </div>
  );
};
