"use client";
import { CATEGORIES } from "@/lib/categories";

interface CategoryChipsProps {
  active: string | null;
  onSelect: (category: string | null) => void;
}

const chip: React.CSSProperties = {
  fontFamily: "var(--font-mono-face)",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.1em",
  padding: "5px 12px 4px",
  border: "1px solid var(--rule)",
  background: "transparent",
  color: "var(--ink-mute)",
  cursor: "pointer",
  transition: "background 0.15s, color 0.15s, border-color 0.15s",
};

const chipActive: React.CSSProperties = {
  background: "var(--ink)",
  color: "var(--paper)",
  borderColor: "var(--ink)",
};

export function CategoryChips({ active, onSelect }: CategoryChipsProps) {
  const options: Array<{ name: string | null; label: string }> = [
    { name: null, label: "All" },
    ...CATEGORIES.map((c) => ({ name: c.name, label: c.name })),
  ];

  return (
    <div
      className="flex flex-wrap items-center"
      style={{ gap: 8 }}
      role="group"
      aria-label="Filter posts by category"
    >
      {options.map((opt) => {
        const isActive = active === opt.name;
        return (
          <button
            key={opt.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(opt.name)}
            style={{ ...chip, ...(isActive ? chipActive : {}) }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
