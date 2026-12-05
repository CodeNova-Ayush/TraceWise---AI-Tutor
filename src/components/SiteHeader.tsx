"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import { TraceWiseLogo } from "@/components/TraceWiseLogo";

const NAV_ITEMS = [
  { href: "/", code: "01", label: "Overview" },
  { href: "/dashboard", code: "02", label: "Dashboard" },
  { href: "/problems", code: "03", label: "Problems (16)" },
  { href: "/visualizer", code: "04", label: "Visualizer" },
  { href: "/learn", code: "05", label: "Concept" },
  { href: "/practice", code: "06", label: "Studio" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{
        backgroundColor: "var(--bg-canvas)",
        borderColor: "var(--border-strong)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 py-1 pr-2">
          <TraceWiseLogo className="h-8 w-8 shrink-0" />
          <div className="leading-none">
            <span className="block text-sm font-extrabold uppercase tracking-tight" style={{ color: "var(--fg-primary)" }}>
              TraceWise
            </span>
            <span className="hidden text-[11px] font-mono-data sm:block" style={{ color: "var(--accent-primary)" }}>
              SYS // REASONING LAB
            </span>
          </div>
        </Link>

        {/* Desktop Command Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                aria-current={active ? "page" : undefined}
                href={item.href}
                className="rounded border px-2.5 py-1.5 font-mono-data text-xs font-semibold uppercase tracking-wide transition-colors"
                style={{
                  color: active ? "var(--accent-primary-fg)" : "var(--fg-primary)",
                  backgroundColor: active ? "var(--accent-primary)" : "var(--bg-panel)",
                  borderColor: active ? "var(--accent-primary)" : "var(--border-subtle)",
                }}
              >
                <span className="opacity-70">{item.code} </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("tracewise:open-guide"))}
            className="btn-secondary hidden min-h-10 cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 font-mono-data text-xs font-bold uppercase sm:inline-flex"
          >
            <span>Guide</span>
          </button>

          <ThemeToggleButton />

          <Link
            href="/practice"
            className="btn-primary hidden min-h-10 items-center gap-1.5 rounded border px-3.5 py-1.5 font-mono-data text-xs font-bold uppercase tracking-wider sm:inline-flex"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <span>Start Studio</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="btn-secondary inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t px-4 py-3 lg:hidden"
          style={{
            backgroundColor: "var(--bg-panel)",
            borderColor: "var(--border-strong)",
          }}
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded border px-3 py-2.5 font-mono-data text-xs font-semibold uppercase"
                style={{
                  color: "var(--fg-primary)",
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-canvas)",
                }}
              >
                [{item.code}] {item.label}
              </Link>
            ))}
            <Link
              href="/practice"
              onClick={() => setMobileOpen(false)}
              className="btn-primary mt-1 inline-flex min-h-11 items-center justify-center gap-2 rounded border px-4 py-2 font-mono-data text-xs font-bold uppercase"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <span>Start Studio</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
