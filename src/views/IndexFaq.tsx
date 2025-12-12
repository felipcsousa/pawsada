"use client";

import { useState } from "react";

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
      {faqs.map((faq, index) => (
        <div
          key={`${faq.q}-${index}`}
          className="border-b border-ink-100 last:border-0 pb-4 last:pb-0"
        >
          <button
            type="button"
            onClick={() => setOpenFaq(openFaq === index ? null : index)}
            className="w-full flex items-center justify-between py-4 text-left hover:text-brand-600 transition-colors"
            aria-expanded={openFaq === index}
          >
            <span className="font-semibold text-lg text-ink-900">{faq.q}</span>
            <span className={`text-2xl transition-transform ${openFaq === index ? "rotate-45" : ""}`}>+</span>
          </button>
          {openFaq === index && (
            <div className="pb-4 text-ink-600 font-light leading-relaxed animate-accordion-down">
              {faq.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
