import { Dog, Cat } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpeciesToggle3DProps {
  type: 'dog' | 'cat';
  selected: boolean;
  onToggle: () => void;
  label: string;
}

export function SpeciesToggle3D({ type, selected, onToggle, label }: SpeciesToggle3DProps) {
  const Icon = type === 'dog' ? Dog : Cat;
  
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-label={`${label} — ${selected ? 'selecionado' : 'não selecionado'}`}
      onClick={onToggle}
      className={cn(
        "flex flex-col items-center gap-4 p-6 rounded-2xl border-2 transition-all duration-200",
        "hover:-translate-y-1 hover:shadow-e3",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
        selected 
          ? "border-brand-400 bg-brand-50 shadow-e2" 
          : "border-ink-200 bg-white hover:border-brand-200"
      )}
    >
      <div className={cn(
        "w-16 h-16 flex items-center justify-center rounded-full transition-colors",
        selected ? "bg-brand-100 text-brand-400" : "bg-ink-100 text-ink-400"
      )}>
        <Icon className="w-8 h-8" />
      </div>
      
      <span className={cn(
        "text-sm font-medium",
        selected ? "text-brand-400" : "text-ink-900"
      )}>
        {label}
      </span>
    </button>
  );
}
