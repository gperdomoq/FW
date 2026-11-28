"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { ChevronDown, Globe } from "lucide-react";

const locales = ["es", "en"] as const;

export function LocaleSwitcher() {
  const pathname = usePathname();
  const currentLocale = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Idioma / Language"
        className="flex items-center gap-1.5 rounded-full border border-tan px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:border-brown"
      >
        <Globe className="h-3.5 w-3.5" />
        {currentLocale.toUpperCase()}
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-20 overflow-hidden rounded-xl border border-tan bg-cream shadow-sm"
        >
          {locales.map((loc) => {
            const newPath = pathname.replace(`/${currentLocale}`, `/${loc}`);
            const isCurrent = loc === currentLocale;
            return (
              <Link
                key={loc}
                href={newPath}
                role="menuitem"
                onClick={() => setOpen(false)}
                aria-current={isCurrent ? "true" : undefined}
                className={
                  isCurrent
                    ? "block px-3 py-2 text-left text-sm font-semibold text-forest transition-colors hover:bg-[#EDE8DB]"
                    : "block px-3 py-2 text-left text-sm text-brown transition-colors hover:bg-[#EDE8DB]"
                }
              >
                {loc.toUpperCase()}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
