'use client';

import { useState, useEffect } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        let ticking = false;

        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    setIsScrolled(window.scrollY > 20);
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <nav
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled
                    ? "bg-white/90 backdrop-blur-md shadow-sm py-4 border-b border-ink-100"
                    : "bg-transparent py-6"
                }`}
        >
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-[100] px-4 py-2 bg-white text-brand-600 font-medium rounded-lg shadow-lg ring-2 ring-brand-600"
            >
                Pular para o conteúdo
            </a>

            <div className="container mx-auto px-4 flex items-center justify-between">
                {/* Logo */}
                <a href="/" className="flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-lg">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-400 flex items-center justify-center text-white shadow-lg group-hover:shadow-brand-200 transition-all duration-300">
                        <svg
                            viewBox="0 0 24 24"
                            className="w-6 h-6 fill-current"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                        >
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" opacity="0.1" />
                            <path d="M18.5 7.5c-.83 0-1.5.67-1.5 1.5 0 .18.04.35.1.5l-2.65 2.65c-.15-.06-.32-.1-.5-.1s-.35.04-.5.1L12.35 11c.06-.15.1-.32.1-.5 0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5c0 .18.04.35.1.5L6.9 14.5c-.15-.06-.32-.1-.5-.1-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5c0-.18-.04-.35-.1-.5l2.65-2.65c.15.06.32.1.5.1s.35-.04.5-.1l1.1 1.1c-.06.15-.1.32-.1.5 0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5c0-.18-.04-.35-.1-.5l3.55-3.55c.15.06.32.1.5.1.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5z" />
                        </svg>
                    </div>
                    <span className={`text-xl font-bold tracking-tight transition-colors ${isScrolled ? "text-ink-900" : "text-ink-900 bg-white/50 px-2 py-0.5 rounded-lg backdrop-blur-sm lg:text-white"}`}>
                        Pawsada
                    </span>
                </a>

                {/* Desktop Menu */}
                <div className="hidden md:flex items-center gap-8">
                    <a
                        href="#features"
                        className={`text-sm font-medium transition-colors hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-lg ${isScrolled ? "text-ink-600" : "text-white/90 hover:text-white"
                            }`}
                    >
                        Recursos
                    </a>
                    <a
                        href="#pricing"
                        className={`text-sm font-medium transition-colors hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-lg ${isScrolled ? "text-ink-600" : "text-white/90 hover:text-white"
                            }`}
                    >
                        Preços
                    </a>
                    <a
                        href="#faq"
                        className={`text-sm font-medium transition-colors hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-lg ${isScrolled ? "text-ink-600" : "text-white/90 hover:text-white"
                            }`}
                    >
                        FAQ
                    </a>

                    <div className="flex items-center gap-4 ml-4">
                        <Button
                            variant="ghost"
                            className={`font-semibold ${isScrolled ? "text-ink-900 hover:bg-ink-100" : "text-white hover:bg-white/20"}`}
                            asChild
                        >
                            <a href="/auth/login">Entrar</a>
                        </Button>
                        <Button
                            className={`rounded-full px-6 font-semibold shadow-md transition-all ${isScrolled
                                    ? "bg-brand-600 hover:bg-brand-700 text-white"
                                    : "bg-white text-brand-600 hover:bg-brand-50"
                                }`}
                            asChild
                        >
                            <a href="/auth/signup">Começar Grátis</a>
                        </Button>
                    </div>
                </div>

                {/* Mobile Menu Button */}
                <button
                    className="md:hidden p-2 text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-lg"
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
                    aria-expanded={isOpen}
                    aria-controls="mobile-menu"
                >
                    {isOpen ? <X /> : <Menu className={isScrolled ? "text-ink-900" : "text-white/90"} />}
                </button>
            </div>

            {/* Mobile Menu Overlay */}
            {isOpen && (
                <div
                    id="mobile-menu"
                    className="absolute top-full left-0 right-0 bg-white border-t border-ink-100 shadow-xl p-4 md:hidden flex flex-col gap-4 animate-accordion-down"
                >
                    <a
                        href="#features"
                        className="p-3 rounded-lg hover:bg-ink-50 text-ink-600 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                        onClick={() => setIsOpen(false)}
                    >
                        Recursos
                    </a>
                    <a
                        href="#pricing"
                        className="p-3 rounded-lg hover:bg-ink-50 text-ink-600 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                        onClick={() => setIsOpen(false)}
                    >
                        Preços
                    </a>
                    <a
                        href="#faq"
                        className="p-3 rounded-lg hover:bg-ink-50 text-ink-600 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                        onClick={() => setIsOpen(false)}
                    >
                        FAQ
                    </a>
                    <hr className="border-ink-100" />
                    <Button variant="outline" className="w-full justify-center" asChild>
                        <a href="/auth/login">Entrar</a>
                    </Button>
                    <Button className="w-full justify-center bg-brand-600 hover:bg-brand-700" asChild>
                        <a href="/auth/signup">
                            Criar conta grátis
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </a>
                    </Button>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
