'use client';

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  {
    label: "Página pública",
    href: "/settings/public-page",
  },
  {
    label: "Capacidade",
    href: "/settings/capacity",
  },
  {
    label: "Conta",
    href: "/settings/account",
  },
];

export function SettingsTabs() {
    const pathname = usePathname();

    return (
        <div className="w-full border-b border-ink-200 bg-surface sticky top-0 z-20">
            <div className="mx-auto w-full max-w-5xl lg:max-w-6xl px-4 lg:px-8">
                <div className="w-full overflow-x-auto overflow-y-hidden no-scrollbar">
                    <div className="flex items-center gap-6">
                        {NAV_ITEMS.map((item) => {
                            const isActive = pathname.startsWith(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        "relative flex items-center py-3 text-sm font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:rounded-sm",
                                        isActive
                                            ? "text-ink-900 box-content border-b-2 border-ink-900 -mb-[2px]"
                                            : "text-ink-500 hover:text-ink-900"
                                    )}
                                >
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
