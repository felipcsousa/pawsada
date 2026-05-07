import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UseFormRegisterReturn } from "react-hook-form";

interface AuthFieldProps {
    id: string;
    label: string;
    type?: string;
    placeholder?: string;
    error?: string;
    register: UseFormRegisterReturn;
    className?: string;
    children?: React.ReactNode;
    autoComplete?: string;
}

export function AuthField({
    id,
    label,
    type = "text",
    placeholder,
    error,
    register,
    className = "",
    children,
    autoComplete,
}: AuthFieldProps) {
    const [showPassword, setShowPassword] = useState(false);
    const isPasswordType = type === "password";
    const inputType = isPasswordType ? (showPassword ? "text" : "password") : type;

    return (
        <div className={`space-y-2 ${className}`}>
            <div className="flex items-center justify-between">
                <Label htmlFor={id}>{label}</Label>
                {children}
            </div>
            <div className="relative">
                <Input
                    id={id}
                    type={inputType}
                    placeholder={placeholder}
                    className={`${error ? "border-red-500 focus-visible:ring-red-500" : ""} ${isPasswordType ? "pr-10" : ""}`}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                    autoComplete={autoComplete}
                    {...register}
                />
                {isPasswordType && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm flex items-center justify-center h-11 w-11 -my-1.5 md:h-8 md:w-8 md:-my-0"
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    >
                        {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                    </button>
                )}
            </div>
            {error && (
                <p id={`${id}-error`} className="text-sm text-red-500" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
