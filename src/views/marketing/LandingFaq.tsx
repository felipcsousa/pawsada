"use client";

import { useState, useCallback, memo } from "react";
import { Plus } from "lucide-react";

export type FaqItem = {
  q: string;
  a: string;
};

type LandingFaqProps = {
  faqs: FaqItem[];
};

type FaqAccordionItemProps = {
  faq: FaqItem;
  index: number;
  isOpen: boolean;
  onToggle: (index: number) => void;
};

// Memoized child component to prevent re-renders of closed items when a different item is toggled.
// This optimization ensures that only the changing items re-render.
const FaqAccordionItem = memo(({ faq, index, isOpen, onToggle }: FaqAccordionItemProps) => {
  const questionId = `faq-question-${index}`;
  const contentId = `faq-content-${index}`;

  return (
    <div
      className="border-b border-ink-100 last:border-0 pb-4 last:pb-0"
    >
      <button
        id={questionId}
        type="button"
        onClick={() => onToggle(index)}
        className="w-full flex items-center justify-between py-4 text-left hover:text-brand-600 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-lg"
        aria-expanded={isOpen}
        aria-controls={contentId}
      >
        <span className="font-semibold text-lg text-ink-900 group-hover:text-brand-600 transition-colors">{faq.q}</span>
        <Plus
          className={`w-6 h-6 transition-transform duration-200 text-ink-400 group-hover:text-brand-600 ${isOpen ? "rotate-45" : ""}`}
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <div
          id={contentId}
          role="region"
          aria-labelledby={questionId}
          className="pb-4 text-ink-600 font-light leading-relaxed animate-accordion-down"
        >
          {faq.a}
        </div>
      )}
    </div>
  );
});

FaqAccordionItem.displayName = "FaqAccordionItem";

export function LandingFaq({ faqs }: LandingFaqProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handleToggle = useCallback((index: number) => {
    setOpenFaq((prev) => (prev === index ? null : index));
  }, []);

  return (
    <div className="space-y-4">
      {faqs.map((faq, index) => (
        <FaqAccordionItem
          key={`${faq.q}-${index}`}
          faq={faq}
          index={index}
          isOpen={openFaq === index}
          onToggle={handleToggle}
        />
      ))}
    </div>
  );
}
