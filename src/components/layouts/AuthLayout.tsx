import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  heroContent: {
    title: string;
    description: string;
    image?: React.ReactNode;
  };
}

export const AuthLayout = ({ children, title, subtitle, heroContent }: AuthLayoutProps) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-surface to-brand-50/30">
      <div className="flex min-h-screen">
        {/* Left side - Form */}
        <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-20 xl:px-24 py-12">
          <div className="w-full max-w-md mx-auto">
            {/* Back to home link */}
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm text-ink-300 hover:text-brand-400 transition-colors mb-8 focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-2 rounded-lg"
              aria-label="Voltar para a página inicial"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para início
            </Link>

            {/* Form content */}
            <div className="space-y-2 mb-8">
              <h1 className="text-3xl font-display font-bold text-ink-900">
                {title}
              </h1>
              <p className="text-base text-ink-300 font-light">
                {subtitle}
              </p>
            </div>

            {children}
          </div>
        </div>

        {/* Right side - Hero */}
        <div className="hidden lg:flex lg:flex-1 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-400 via-brand-500 to-brand-600" />
          
          <div className="relative z-10 flex flex-col justify-center items-center text-center px-12 py-24">
            {heroContent.image && (
              <div className="mb-8">
                {heroContent.image}
              </div>
            )}
            
            <h2 className="text-4xl font-display font-bold text-white mb-4">
              {heroContent.title}
            </h2>
            <p className="text-lg text-white/90 font-light max-w-md">
              {heroContent.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
