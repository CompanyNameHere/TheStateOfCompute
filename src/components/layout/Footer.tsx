export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2"
      style={{
        marginTop: 96,
        paddingTop: 20,
        borderTop: "1px solid var(--ink)",
        fontFamily: "var(--font-mono-face)",
        fontSize: 11,
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        color: "var(--ink-mute)",
      }}
    >
      <span>The State of Compute — written by humans</span>
      <span>Set in Source Serif &amp; JetBrains Mono</span>
      <span>
        <a href="/feed.xml" style={{ color: "inherit" }}>
          RSS
        </a>{" "}
        · © {year}
      </span>
    </footer>
  );
}
