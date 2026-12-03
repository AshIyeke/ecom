import * as React from "react";
import { Body, Button, Column, Container, Head, Hr, Html, Link, Preview, Row, Section, Text } from "@react-email/components";

/**
 * Email building blocks in the shop's v6 style: canvas ground, ink type, square
 * buttons, caramel eyebrow, ink footer. DM Sans where the client has it,
 * Helvetica otherwise; the wordmark falls back to Georgia (no web fonts in most inboxes).
 */
export const C = {
  canvas: "#FFFEFC",
  panel: "#F9F6F0",
  ink: "#1B1B19",
  soft: "#5B534D",
  caramel: "#935C37",
  line: "#ECE6DD",
  berry: "#B4002A",
  onInkSoft: "#BDB5AC",
  sage: "#4F5D4A",
  sageBg: "#E6EBE3",
};
const sans = "'DM Sans', Helvetica, Arial, sans-serif";

export function EmailLayout({
  preview,
  children,
  footerNote,
  unsubscribeUrl,
}: {
  preview: string;
  children: React.ReactNode;
  footerNote?: string;
  unsubscribeUrl?: string;
}) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, background: C.canvas, color: C.ink, fontFamily: sans }}>
        <Container style={{ maxWidth: 560, padding: "40px 16px" }}>
          <Text style={{ margin: "0 0 32px", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 22, letterSpacing: "0.24em", textTransform: "uppercase", color: C.ink }}>
            Oud <span style={{ fontStyle: "italic", letterSpacing: 0 }}>&amp;</span> Origin
          </Text>
          {children}
          <Section style={{ background: C.ink, padding: "20px 24px", marginTop: 40 }}>
            <Text style={{ margin: 0, fontSize: 12, lineHeight: "18px", color: C.onInkSoft }}>
              Oud &amp; Origin · Lagos
              {footerNote ? <><br />{footerNote}</> : null}
              {unsubscribeUrl ? (
                <>
                  <br />
                  <Link href={unsubscribeUrl} style={{ color: C.onInkSoft, textDecoration: "underline" }}>Unsubscribe</Link>
                </>
              ) : null}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: C.caramel }}>{children}</Text>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={{ margin: "0 0 16px", fontSize: 26, lineHeight: "32px", fontWeight: 300, letterSpacing: "0.02em", textTransform: "uppercase", color: C.ink }}>{children}</Text>;
}

export function P({ children, soft = false, style }: { children: React.ReactNode; soft?: boolean; style?: React.CSSProperties }) {
  return <Text style={{ margin: "0 0 16px", fontSize: 15, lineHeight: "23px", color: soft ? C.soft : C.ink, ...style }}>{children}</Text>;
}

export function Small({ children }: { children: React.ReactNode }) {
  return <Text style={{ margin: "0 0 8px", fontSize: 13, lineHeight: "19px", color: C.soft }}>{children}</Text>;
}

export function Cta({ href, children, secondary = false }: { href: string; children: React.ReactNode; secondary?: boolean }) {
  return (
    <Section style={{ margin: "8px 0 24px" }}>
      <Button
        href={href}
        style={{
          display: "inline-block",
          padding: "16px 28px",
          fontSize: 13,
          fontWeight: 500,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          textDecoration: "none",
          border: `1px solid ${C.ink}`,
          background: secondary ? "transparent" : C.ink,
          color: secondary ? C.ink : C.canvas,
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

export function Panel({ children, tone = "panel" }: { children: React.ReactNode; tone?: "panel" | "sage" | "berry" }) {
  const bg = tone === "sage" ? C.sageBg : C.panel;
  return (
    <Section style={{ background: bg, padding: "20px 24px", margin: "0 0 24px", borderLeft: tone === "berry" ? `2px solid ${C.berry}` : undefined }}>
      {children}
    </Section>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={{ margin: "0 0 4px", fontSize: 12, color: C.soft }}>{children}</Text>;
}

export function Rule() {
  return <Hr style={{ borderColor: C.line, margin: "8px 0" }} />;
}

export type EmailLine = { name: string; detail?: string | null; qty: number; amount: string };

/** Items table: name and detail on the left, amount on the right. */
export function Lines({ lines }: { lines: EmailLine[] }) {
  return (
    <Section style={{ margin: "0 0 8px" }}>
      <Hr style={{ borderColor: C.line, margin: 0 }} />
      {lines.map((l, i) => (
        <React.Fragment key={i}>
          <Row style={{ padding: "12px 0" }}>
            <Column style={{ verticalAlign: "top" }}>
              <Text style={{ margin: 0, fontSize: 14, lineHeight: "20px", color: C.ink }}>
                {l.name}
                {l.qty > 1 ? <span style={{ color: C.soft }}> × {l.qty}</span> : null}
              </Text>
              {l.detail ? <Text style={{ margin: 0, fontSize: 12, lineHeight: "18px", color: C.soft }}>{l.detail}</Text> : null}
            </Column>
            <Column align="right" style={{ verticalAlign: "top", width: 120 }}>
              <Text style={{ margin: 0, fontSize: 14, lineHeight: "20px", fontWeight: 600, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{l.amount}</Text>
            </Column>
          </Row>
          <Hr style={{ borderColor: C.line, margin: 0 }} />
        </React.Fragment>
      ))}
    </Section>
  );
}

export function Totals({ rows, total, note }: { rows: [string, string][]; total: [string, string]; note?: string }) {
  return (
    <Section style={{ margin: "0 0 24px" }}>
      {rows.map(([k, v]) => (
        <Row key={k}>
          <Column><Text style={{ margin: "4px 0", fontSize: 14, color: C.ink }}>{k}</Text></Column>
          <Column align="right"><Text style={{ margin: "4px 0", fontSize: 14, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{v}</Text></Column>
        </Row>
      ))}
      <Hr style={{ borderColor: C.ink, margin: "8px 0" }} />
      <Row>
        <Column><Text style={{ margin: "4px 0", fontSize: 15, fontWeight: 600, color: C.ink }}>{total[0]}</Text></Column>
        <Column align="right"><Text style={{ margin: "4px 0", fontSize: 18, fontWeight: 600, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{total[1]}</Text></Column>
      </Row>
      {note ? <Text style={{ margin: "4px 0 0", fontSize: 12, color: C.soft }}>{note}</Text> : null}
    </Section>
  );
}

export function KeyValues({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <Section style={{ margin: "0 0 24px" }}>
      {items.map(([k, v]) => (
        <Section key={k} style={{ margin: "0 0 12px" }}>
          <Label>{k}</Label>
          <Text style={{ margin: 0, fontSize: 14, lineHeight: "20px", color: C.ink }}>{v}</Text>
        </Section>
      ))}
    </Section>
  );
}
