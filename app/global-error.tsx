"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-NG">
      <body style={{ margin: 0, background: "#FFFEFC", color: "#1B1B19", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "96px 24px" }}>
          <p style={{ fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: "#935C37" }}>Oud &amp; Origin</p>
          <h1 style={{ fontWeight: 300, fontSize: 28, textTransform: "uppercase" }}>We&rsquo;ll be right back</h1>
          <p style={{ color: "#5B534D" }}>The shop hit a problem. Your bag is safe.</p>
          <button onClick={reset} style={{ marginTop: 24, height: 52, padding: "0 28px", background: "#1B1B19", color: "#FFFEFC", border: 0, fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
