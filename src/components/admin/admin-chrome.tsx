import Link from "next/link";

import { ArrowUpRight, ChefHat } from "@/components/icons";

export function AdminTopbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href="/admin" className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-cream">
            <ChefHat className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-base font-bold leading-none text-forest">
              Chef studio
            </span>
            <span className="mt-1 block truncate text-[0.6rem] uppercase tracking-[0.14em] text-ink/40">
              Chefodigowa · content desk
            </span>
          </span>
        </Link>

        <Link
          href="/"
          target="_blank"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-forest/20 px-3 py-1.5 text-[0.68rem] font-semibold text-forest transition-colors hover:bg-forest/5 sm:px-4 sm:text-[0.72rem]"
        >
          <span className="hidden sm:inline">View website</span>
          <span className="sm:hidden">Website</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}

export function AdminFooter() {
  return (
    <footer className="border-t border-ink/10 bg-paper/60">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-5 py-5 text-[0.66rem] text-ink/40 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© 2026 Chefodigowa · Studio workspace</span>
        <span>Private area · Separate from the public website</span>
      </div>
    </footer>
  );
}
