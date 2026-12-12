import React from "react";
import { ChevronDown } from "lucide-react";

// A plain list of questions; each one opens in place
const Faq = ({ items }) => (
  <div className="rows border-y border-line">
    {items.map((faq) => (
      <details key={faq.question} className="group">
        <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
          {faq.question}
          <ChevronDown
            className="h-[18px] w-[18px] flex-shrink-0 text-soft group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <p className="max-w-2xl pb-4 text-[15px] leading-relaxed text-soft">{faq.answer}</p>
      </details>
    ))}
  </div>
);

export default Faq;
