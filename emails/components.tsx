import * as React from "react";
import { Body, Button, Column, Container, Head, Hr, Html, Img, Link, Preview, Row, Section, Text } from "@react-email/components";

/**
 * Email building blocks (Figma Emails 3:9, e.g. Order confirmed 515:131): 600 wide canvas, centred
 * wordmark over a rule, light sentence-case headline, step bars, full-width ink button, item rows
 * with photos, soft totals, a help block and soft footer links. DM Sans where the client has it,
 * Helvetica otherwise; the wordmark falls back to Georgia.
 */
export const C = {
  canvas: "#FFFEFC",
  panel: "#F9F6F0",
  ink: "#1B1B19",
  soft: "#5B534D",
  caramel: "#935C37",
  line: "#ECE6DD",
  berry: "#B4002A",
  accent: "#22315C",
};
const sans = "'DM Sans', Helvetica, Arial, sans-serif";
const PHONE_CSS = `
  @media (max-width: 480px) {
    .oo-wrap { padding: 0 20px !important; }
    .oo-h1 { font-size: 28px !important; line-height: 34px !important; }
    .oo-step-note { display: none !important; }
  }
`;

export type Shop = { url: string; address: string; whatsapp: string | null };

export function EmailLayout({
  preview,
  children,
  shop,
  reason,
  help,
  links = "customer",
  unsubscribeUrl,
}: {
  preview: string;
  children: React.ReactNode;
  shop: Shop;
  /** "You get this email because …" */
  reason: string;
  /** The help line (default names WhatsApp only when the shop has a number); false hides the block. */
  help?: string | false;
  links?: "customer" | "newsletter" | "none";
  unsubscribeUrl?: string;
}) {
  const footerLinks: [string, string][] =
    links === "none"
      ? []
      : [
          ["Delivery", `${shop.url}/delivery`],
          ["Returns", `${shop.url}/returns`],
          ["Contact us", `${shop.url}/contact`],
          links === "newsletter" && unsubscribeUrl ? ["Unsubscribe", unsubscribeUrl] : ["Email settings", unsubscribeUrl ?? `${shop.url}/account/alerts`],
        ];
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
        <style>{PHONE_CSS}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, background: C.canvas, color: C.ink, fontFamily: sans }}>
        <Container className="oo-wrap" style={{ maxWidth: 600, padding: "0 40px", background: C.canvas }}>
          <Section style={{ padding: "28px 0 24px", textAlign: "center" }}>
            <Link href={shop.url} style={{ textDecoration: "none", color: C.ink, fontFamily: "'Cormorant Garamond', Georgia, 'Times New Roman', serif", fontSize: 17, letterSpacing: "4px" }}>
              OUD <span style={{ fontStyle: "italic", letterSpacing: 0, color: C.accent }}>&amp;</span> ORIGIN
            </Link>
          </Section>
          <Hr style={{ borderColor: C.line, margin: "0 0 40px" }} />
          {children}
          <Section style={{ height: 36 }} />
          {help !== false && (
            <Section style={{ borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`, padding: "20px 0" }}>
              <Text style={{ margin: "0 0 6px", fontSize: 14, lineHeight: "21px", color: C.ink }}>
                {help ?? (shop.whatsapp ? "Questions? Reply to this email, or chat with us on WhatsApp." : "Questions? Reply to this email, or send us a message.")}
              </Text>
              {shop.whatsapp ? (
                <Link href={shop.whatsapp} style={{ fontSize: 14, fontWeight: 500, color: C.ink, textDecoration: "underline" }}>Chat on WhatsApp</Link>
              ) : (
                <Link href={`${shop.url}/contact`} style={{ fontSize: 14, fontWeight: 500, color: C.ink, textDecoration: "underline" }}>Message us</Link>
              )}
            </Section>
          )}
          <Section style={{ padding: "24px 0 32px" }}>
            {footerLinks.length > 0 && (
              <Text style={{ margin: "0 0 12px", fontSize: 13, color: C.soft }}>
                {footerLinks.map(([label, href], i) => (
                  <React.Fragment key={label}>
                    {i > 0 && <span style={{ display: "inline-block", width: 20 }} />}
                    <Link href={href} style={{ color: C.soft, textDecoration: "underline" }}>{label}</Link>
                  </React.Fragment>
                ))}
              </Text>
            )}
            <Text style={{ margin: 0, fontSize: 12, lineHeight: "18px", color: C.soft }}>
              OUD &amp; ORIGIN, {shop.address}. {reason}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** Light sentence-case headline (36 px, 28 px on the phone). */
export function H1({ children }: { children: React.ReactNode }) {
  return <Text className="oo-h1" style={{ margin: "0 0 14px", fontSize: 36, lineHeight: "44px", fontWeight: 300, color: C.ink }}>{children}</Text>;
}

/** Lead paragraph under the headline. */
export function Lead({ children }: { children: React.ReactNode }) {
  return <Text style={{ margin: "0 0 28px", fontSize: 16, lineHeight: "25px", color: C.ink }}>{children}</Text>;
}

export function P({ children, soft = false, style }: { children: React.ReactNode; soft?: boolean; style?: React.CSSProperties }) {
  return <Text style={{ margin: "0 0 16px", fontSize: 15, lineHeight: "23px", color: soft ? C.soft : C.ink, ...style }}>{children}</Text>;
}

/** Soft 14 px note. */
export function Note({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <Text style={{ margin: "0 0 16px", fontSize: 14, lineHeight: "21px", color: C.soft, ...style }}>{children}</Text>;
}

export type Step = { label: string; note?: string | null; done: boolean };

/** Four step bars: ink when done, line when not (Figma 515:142). */
export function Steps({ steps }: { steps: Step[] }) {
  return (
    <Section style={{ margin: "0 0 28px" }}>
      <Row>
        {steps.map((s, i) => (
          <Column key={s.label} style={{ verticalAlign: "top", width: `${100 / steps.length}%`, paddingLeft: i === 0 ? 0 : 5, paddingRight: i === steps.length - 1 ? 0 : 5 }}>
            <div style={{ height: 3, background: s.done ? C.ink : C.line, lineHeight: "3px", fontSize: 1 }}>&nbsp;</div>
            <Text style={{ margin: "6px 0 0", fontSize: 13, fontWeight: s.done ? 500 : 400, color: s.done ? C.ink : C.soft }}>{s.label}</Text>
            {s.note ? <Text className="oo-step-note" style={{ margin: "6px 0 0", fontSize: 12, color: C.soft }}>{s.note}</Text> : null}
          </Column>
        ))}
      </Row>
    </Section>
  );
}

/** Full-width ink button, with an optional underlined link under it. */
export function Cta({ href, children, link }: { href: string; children: React.ReactNode; link?: { href: string; label: string } }) {
  return (
    <Section style={{ margin: "0 0 24px" }}>
      <Button
        href={href}
        style={{ display: "block", width: "100%", boxSizing: "border-box", padding: "18px 28px", textAlign: "center", fontSize: 13, fontWeight: 500, letterSpacing: "1.04px", textTransform: "uppercase", textDecoration: "none", background: C.ink, color: C.canvas }}
      >
        {children}
      </Button>
      {link && (
        <Text style={{ margin: "14px 0 0" }}>
          <Link href={link.href} style={{ fontSize: 14, fontWeight: 500, color: C.ink, textDecoration: "underline" }}>{link.label}</Link>
        </Text>
      )}
    </Section>
  );
}

/** "In this order", "What was held"…: 18 px heading over a rule. */
export function Heading({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Text style={{ margin: "0 0 4px", fontSize: 18, color: C.ink }}>{children}</Text>
      <Hr style={{ borderColor: C.line, margin: 0 }} />
    </>
  );
}

export type EmailLine = { name: string; detail?: string | null; amount: string; image?: string | null; href?: string };

/** Item rows: 56 × 70 photo, name and detail, amount on the right. */
export function Lines({ lines }: { lines: EmailLine[] }) {
  return (
    <Section style={{ margin: 0 }}>
      {lines.map((l, i) => (
        <React.Fragment key={i}>
          <Row style={{ padding: "16px 0" }}>
            {l.image !== undefined && (
              <Column style={{ width: 72, verticalAlign: "middle" }}>
                {l.image ? <Img src={l.image} alt="" width={56} height={70} style={{ display: "block", objectFit: "cover", background: C.panel }} /> : <div style={{ width: 56, height: 70, background: C.panel }} />}
              </Column>
            )}
            <Column style={{ verticalAlign: "middle" }}>
              <Text style={{ margin: 0, fontSize: 15, lineHeight: "20px", color: C.ink }}>
                {l.href ? <Link href={l.href} style={{ color: C.ink, textDecoration: "none" }}>{l.name}</Link> : l.name}
              </Text>
              {l.detail ? <Text style={{ margin: "4px 0 0", fontSize: 13, lineHeight: "18px", color: C.soft }}>{l.detail}</Text> : null}
            </Column>
            {l.amount && (
              <Column align="right" style={{ verticalAlign: "middle", width: 110 }}>
                <Text style={{ margin: 0, fontSize: 15, color: C.ink, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{l.amount}</Text>
              </Column>
            )}
          </Row>
          <Hr style={{ borderColor: C.line, margin: 0 }} />
        </React.Fragment>
      ))}
    </Section>
  );
}

/** Soft rows, then the last one in ink with a bigger figure. */
export function Totals({ rows, total }: { rows: [string, string][]; total: [string, string] }) {
  return (
    <Section style={{ margin: "16px 0 12px" }}>
      {rows.map(([k, v]) => (
        <Row key={k}>
          <Column><Text style={{ margin: "6px 0", fontSize: 14, color: C.soft }}>{k}</Text></Column>
          <Column align="right"><Text style={{ margin: "6px 0", fontSize: 14, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{v}</Text></Column>
        </Row>
      ))}
      <Row>
        <Column><Text style={{ margin: "6px 0", fontSize: 14, color: C.ink }}>{total[0]}</Text></Column>
        <Column align="right"><Text style={{ margin: "6px 0", fontSize: 16, fontWeight: 500, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{total[1]}</Text></Column>
      </Row>
    </Section>
  );
}

/** Label over value with a rule under it ("Delivering to", "Where", "When"). */
export function Info({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <Section style={{ margin: "0 0 16px" }}>
      {items.map(([k, v]) => (
        <Section key={k} style={{ padding: "14px 0", borderBottom: `1px solid ${C.line}` }}>
          <Text style={{ margin: "0 0 4px", fontSize: 13, color: C.soft }}>{k}</Text>
          <Text style={{ margin: 0, fontSize: 15, lineHeight: "21px", color: C.ink }}>{v}</Text>
        </Section>
      ))}
    </Section>
  );
}

/** Panel note: 15 px title, 13 px soft text (rider, refund, what you'll see). */
export function Panel({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <Section style={{ background: C.panel, padding: "20px 24px", margin: "0 0 28px" }}>
      {title && <Text style={{ margin: children ? "0 0 6px" : 0, fontSize: 15, color: C.ink }}>{title}</Text>}
      {children && <Text style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: C.soft }}>{children}</Text>}
    </Section>
  );
}

/** Big code in a panel (sign-in code). */
export function CodeBox({ code }: { code: string }) {
  return (
    <Section style={{ background: C.panel, padding: "24px", margin: "0 0 28px", textAlign: "center" }}>
      <Text style={{ margin: 0, fontSize: 40, letterSpacing: "6px", color: C.ink, fontVariantNumeric: "tabular-nums" }}>{code}</Text>
    </Section>
  );
}

export type LinkRow = { title: string; text: string; href: string };

/** Rows with an arrow (welcome, newsletter, back in stock). */
export function LinkRows({ rows }: { rows: LinkRow[] }) {
  return (
    <Section style={{ margin: "0 0 28px" }}>
      {rows.map((r) => (
        <Link key={r.title} href={r.href} style={{ display: "block", textDecoration: "none", borderBottom: `1px solid ${C.line}` }}>
          <Row style={{ padding: "14px 0" }}>
            <Column>
              <Text style={{ margin: 0, fontSize: 15, color: C.ink }}>{r.title}</Text>
              <Text style={{ margin: "2px 0 0", fontSize: 13, color: C.soft }}>{r.text}</Text>
            </Column>
            <Column align="right" style={{ width: 24 }}>
              <Text style={{ margin: 0, fontSize: 16, color: C.ink }}>&rarr;</Text>
            </Column>
          </Row>
        </Link>
      ))}
    </Section>
  );
}

/** Wide photo (ready to collect). */
export function Photo({ src, alt = "" }: { src: string; alt?: string }) {
  return <Img src={src} alt={alt} width={520} style={{ display: "block", width: "100%", height: "auto", margin: "0 0 20px" }} />;
}
