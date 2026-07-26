"use client";
import { useEffect, useState } from "react";

const buttonStyle: React.CSSProperties = {
  fontFamily: "var(--font-mono-face)",
  fontSize: 11,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--ink-mute)",
  border: "1px solid var(--rule)",
  padding: "3px 8px",
  background: "transparent",
  cursor: "pointer",
  transition: "border-color 0.15s, color 0.15s",
};

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }

  // Render a placeholder on the server to avoid a hydration mismatch
  if (!mounted) {
    return (
      <button aria-label="Toggle dark mode" style={{ ...buttonStyle, opacity: 0 }}>
        [ ◐ ]
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
      className="hover:opacity-70"
      style={buttonStyle}
    >
      [ {isDark ? "☀" : "◐"} ]
    </button>
  );
}
