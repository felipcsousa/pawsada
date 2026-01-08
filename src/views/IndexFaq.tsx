"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

export type FaqItem = {
  q: string;
  a: string;
};

type IndexFaqProps = {
  faqs: FaqItem[];
};

export function IndexFaq({ faqs }: IndexFaqProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      {faqs.map((faq, index) => {
        const questionId = `faq-question-${index}`;
        const contentId = `faq-content-${index}`;
        const isOpen = openFaq === index;

        return (
          <div
            key={`${faq.q}-${index}`}
            className="border-b border-ink-100 last:border-0 pb-4 last:pb-0"
          >
            <button
              id={questionId}
              type="button"
              onClick={() => setOpenFaq(isOpen ? null : index)}
              className="w-full flex items-center justify-between py-4 text-left hover:text-brand-600 transition-colors group"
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
      })}
    </div>
  );
}
