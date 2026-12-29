import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS, FaqItem } from '../data/siteContent';

interface FaqAccordionProps {
  items?: FaqItem[];
  compact?: boolean;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({
  items = FAQ_ITEMS,
  compact = false,
}) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-2.5">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className={`overflow-hidden rounded-2xl border transition ${
              isOpen
                ? 'border-accent/40 bg-surface/95 shadow-lg shadow-black/20'
                : 'border-white/10 bg-surface/80 hover:border-white/20'
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className={`flex w-full items-center justify-between gap-4 text-left ${
                compact ? 'px-4 py-3.5' : 'px-5 py-4'
              }`}
            >
              <span
                className={`font-medium text-ink ${
                  compact ? 'text-sm' : 'text-[15px] sm:text-base'
                }`}
              >
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-accent transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div
                className={`border-t border-white/[0.06] text-ink-muted leading-relaxed ${
                  compact ? 'px-4 py-3 text-xs sm:text-[13px]' : 'px-5 py-3.5 text-sm'
                }`}
              >
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
