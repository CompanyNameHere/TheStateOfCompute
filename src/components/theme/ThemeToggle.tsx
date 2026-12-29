"use client";
import { useSyncExternalStore } from "react";

const THEME_CHANGE_EVENT = "tsoc-theme-change";

function subscribeToTheme(onStoreChange: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerThemeSnapshot() {
  return false;
}

function subscribeToMount() {
  return () => {};
}

function getMountedSnapshot() {
  return true;
}

function getServerMountedSnapshot() {
  return false;
}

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
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const mounted = useSyncExternalStore(
    subscribeToMount,
    getMountedSnapshot,
    getServerMountedSnapshot
  );

  function toggle() {
    const next = !isDark;
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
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
