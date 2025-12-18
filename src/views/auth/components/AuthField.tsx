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
}: AuthFieldProps) {
    return (
        <div className={`space-y-2 ${className}`}>
            <div className="flex items-center justify-between">
                <Label htmlFor={id}>{label}</Label>
                {children}
            </div>
            <Input
                id={id}
                type={type}
                placeholder={placeholder}
                className={error ? "border-red-500 focus-visible:ring-red-500" : ""}
                {...register}
            />
            {error && (
                <p className="text-sm text-red-500" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
