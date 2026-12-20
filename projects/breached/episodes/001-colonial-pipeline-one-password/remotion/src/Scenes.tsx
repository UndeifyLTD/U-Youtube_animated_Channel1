import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { Appear, C, abs, hd, inter, lab, mono, prog, useT } from "./kit";

const Easing_inOut = Easing.inOut(Easing.quad);
const root: React.CSSProperties = { fontFamily: inter, color: C.ink };
const dots = (n: number, size: number, gap: number, start: number, step: number, color = C.ink) =>
  Array.from({ length: n }, (_, i) => (
    <Appear key={i} start={start + i * step} dur={0.12} s={0.4}>
      <div style={{ width: size, height: size, borderRadius: "50%", background: color, marginRight: gap }} />
    </Appear>
  ));
const row: React.CSSProperties = { display: "flex", alignItems: "center" };

export const S1: React.FC = () => {
  const t = useT();
  const btn = prog(t, 2.7, 0.2);
  return (
    <AbsoluteFill style={root}>
      <Appear start={0} dur={0.5} y={36} s={1.05} fade={false} style={{ ...hd, top: 330, fontSize: 124 }}>
        <div>ONE</div><div style={{ color: C.red }}>PASSWORD</div>
      </Appear>
      <Appear start={0.3} dur={0.5} y={60} style={abs(740, { height: 290, background: C.panel, border: `2px solid ${C.line}`, borderRadius: 18, padding: 34, boxSizing: "border-box" })}>
        <div style={lab}>VPN LOGIN</div>
        <div style={{ ...row, marginTop: 18, height: 84, border: "2px solid #3a4658", borderRadius: 10, padding: "0 24px", boxSizing: "border-box" }}>{dots(12, 22, 12, 0.9, 0.1)}</div>
        <div style={{ marginTop: 26, height: 66, borderRadius: 10, background: interpolate(btn, [0, 1], [0, 1]) > 0 ? `color-mix(in srgb, ${C.red} ${btn * 100}%, #1d2733)` : "#1d2733", color: btn > 0.5 ? "#fff" : C.dim, fontWeight: 700, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: "0.12em" }}>SIGN IN</div>
      </Appear>
    </AbsoluteFill>
  );
};

export const S2: React.FC = () => {
  const t = useT();
  const bars = [0, 1, 2, 3, 4];
  return (
    <AbsoluteFill style={root}>
      <Appear start={0} dur={0.35} y={30} style={{ ...hd, top: 320, fontSize: 124 }}>NOT <span style={{ color: C.cy }}>WEAK</span></Appear>
      <Appear start={1.3} dur={0.3} style={abs(490, lab)}>CEO TOLD THE SENATE</Appear>
      <Appear start={1.4} dur={0.4} y={40} style={abs(560, { height: 130, background: C.panel, border: "2px solid #3a4658", borderRadius: 14, padding: "0 28px", boxSizing: "border-box", display: "flex", alignItems: "center" })}>
        {dots(18, 20, 9, 1.8, 0.06)}
      </Appear>
      <div style={abs(720, { display: "flex", gap: 10 })}>
        {bars.map((i) => (
          <div key={i} style={{ flex: 1, height: 16, borderRadius: 8, background: C.cy, transformOrigin: "left center", scale: `${prog(t, 3.2 + i * 0.12, 0.25)} 1` }} />
        ))}
      </div>
      <Appear start={3.6} dur={0.2} style={abs(754, { ...lab, color: C.cy })}>COMPLICATED</Appear>
      <Appear start={4.6} dur={0.3} y={30} style={abs(850, { width: "auto", fontFamily: mono, fontSize: 62, fontWeight: 700, color: C.dim, padding: "10px 24px", border: "2px dashed #3a4658", borderRadius: 12 })}>Colonial123</Appear>
      <div style={{ position: "absolute", left: 118, top: 894, width: 372 * prog(t, 5.0, 0.35), height: 8, background: C.red, borderRadius: 4 }} />
      <Appear start={5.5} dur={0.25} s={1.3} style={{ position: "absolute", left: 600, top: 870, fontWeight: 900, fontSize: 44, color: C.red }}>NOT THIS</Appear>
    </AbsoluteFill>
  );
};

const Row: React.FC<{ top: number; start: number; title: string; sub: string; tog: string; mul?: number; border?: string; titleColor?: string; glow?: number; children?: React.ReactNode }> = ({ top, start, title, sub, tog, mul = 1, border = C.line, titleColor = C.ink, glow = 0, children }) => (
  <Appear start={start} dur={0.35} x={-60} mul={mul} style={abs(top, { height: 120, background: C.panel, border: `2px solid ${border}`, borderRadius: 16, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px", fontWeight: 700, fontSize: 42 })}>
    <div style={{ color: titleColor }}>{title}<div style={{ fontFamily: mono, fontSize: 28, color: C.dim, fontWeight: 400, marginTop: 4 }}>{sub}</div></div>
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      {children}
      <div style={{ width: 104, height: 54, borderRadius: 27, background: tog, position: "relative", boxShadow: `0 0 ${glow}px rgba(255,64,64,0.9)` }}>
        <div style={{ position: "absolute", right: 6, top: 6, width: 42, height: 42, borderRadius: "50%", background: C.ground }} />
      </div>
    </div>
  </Appear>
);

export const S3: React.FC = () => {
  const t = useT();
  const dim = 1 - 0.65 * prog(t, 2.6, 0.3);
  const border = interpolate(t, [1.5, 1.75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) > 0 ? `color-mix(in srgb, ${C.red} ${prog(t, 1.5, 0.25) * 100}%, ${C.line})` : C.line;
  const tc = `color-mix(in srgb, ${C.dim} ${prog(t, 2.8, 0.4) * 100}%, ${C.ink})`;
  const glow = interpolate(t, [4.8, 5.2, 5.6, 6.0], [0, 40, 0, 40], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={root}>
      <Appear start={0.2} dur={0.35} y={30} style={{ ...hd, top: 320, fontSize: 104 }}>OLD VPN<br /><span style={{ color: C.red }}>ACCOUNT</span></Appear>
      <Row top={600} start={0.7} title="Email" sub="in use" tog={C.cy} mul={dim} />
      <Row top={736} start={0.9} title="Files" sub="in use" tog={C.cy} mul={dim} />
      <Row top={872} start={1.2} title="VPN (old)" sub="no longer used" tog={C.red} border={border} titleColor={tc} glow={glow}>
        <Appear start={3.0} dur={0.25} s={1.4} style={{ fontFamily: mono, fontSize: 28, fontWeight: 700, background: C.line, padding: "6px 14px", borderRadius: 8 }}>UNUSED</Appear>
      </Row>
      <Appear start={4.7} dur={0.3} y={20} style={abs(1010, { fontFamily: mono, fontSize: 34, fontWeight: 700, color: C.red, letterSpacing: "0.1em" })}>STILL SWITCHED ON</Appear>
    </AbsoluteFill>
  );
};

export const S4: React.FC = () => (
  <AbsoluteFill style={root}>
    <Appear start={0.2} dur={0.4} s={0.6} style={{ position: "absolute", left: 330, top: 400, width: 360, height: 420 }}>
      <svg viewBox="0 0 360 420" width={360} height={420} fill="none">
        <path d="M90 190 V120 a90 90 0 0 1 180 0 V190" stroke={C.red} strokeWidth={26} strokeLinecap="round" />
        <rect x={40} y={180} width={280} height={220} rx={28} fill={C.red} />
        <circle cx={180} cy={270} r={26} fill={C.ground} />
        <rect x={170} y={280} width={20} height={60} rx={8} fill={C.ground} />
      </svg>
    </Appear>
    <Appear start={1.3} dur={0.3} y={24} style={abs(850, { textAlign: "center", fontWeight: 900, fontSize: 76, letterSpacing: "-0.02em" })}>PASSWORD</Appear>
    <Appear start={2.1} dur={0.3} y={24} style={abs(960, { height: 84, border: "3px dashed #3a4658", borderRadius: 14, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: mono, fontSize: 34, color: C.dim })}>2ND STEP: NONE</Appear>
  </AbsoluteFill>
);

export const S5: React.FC = () => {
  const t = useT();
  const k = t >= 3.1 ? ((t - 3.1) % 0.8) / 0.8 : 1;
  return (
    <AbsoluteFill style={root}>
      <Appear start={0} dur={0.35} y={30} style={{ ...hd, top: 320, fontSize: 84 }}>EARLIEST SIGN<br />OF ATTACKERS<br /><span style={{ color: C.red }}>INSIDE</span></Appear>
      <div style={{ position: "absolute", left: 130, top: 990, height: 6, borderRadius: 3, background: "#3a4658", width: 760 * interpolate(t, [0.8, 2.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing_inOut }) }} />
      {[200, 340, 480, 780].map((x, i) => (
        <Appear key={x} start={1.2 + i * 0.15} dur={0.2} style={{ position: "absolute", left: x, top: 970, width: 4, height: 46, background: "#3a4658" }}><div /></Appear>
      ))}
      <Appear start={2.7} dur={0.3} s={0} style={{ position: "absolute", left: 640, top: 970, width: 46, height: 46, borderRadius: "50%", background: C.red, boxShadow: `0 0 0 ${40 * k}px rgba(255,64,64,${0.8 * (1 - k)})` }}><div /></Appear>
      <Appear start={2.8} dur={0.4} y={40} style={abs(690, { fontWeight: 900, fontSize: 150, letterSpacing: "-0.03em", lineHeight: 0.92 })}>
        <div>29 APRIL</div><div style={{ color: C.red }}>2021</div>
      </Appear>
    </AbsoluteFill>
  );
};

export const S6: React.FC = () => (
  <AbsoluteFill style={root}>
    <Appear start={0} dur={0.3} y={16} style={abs(320, { fontFamily: mono, fontWeight: 700, fontSize: 34, letterSpacing: "0.1em" })}>SENATE HEARING · JUNE 2021</Appear>
    <Appear start={0.4} dur={0.3} style={abs(376, { ...lab, fontSize: 28 })}>Insurance Journal, Dark Reading</Appear>
    <Appear start={0.6} dur={0.4} s={0.8} style={{ position: "absolute", left: 390, top: 450, width: 240, height: 300 }}>
      <svg viewBox="0 0 240 300" width={240} height={300} fill="none">
        <rect x={80} y={10} width={80} height={150} rx={40} fill={C.ink} />
        <path d="M40 130 a80 80 0 0 0 160 0" stroke={C.ink} strokeWidth={14} strokeLinecap="round" />
        <path d="M120 210 V270 M70 280 H170" stroke={C.ink} strokeWidth={14} strokeLinecap="round" />
      </svg>
    </Appear>
    <Appear start={2.6} dur={0.3} s={1.25} style={abs(790, { fontWeight: 900, fontSize: 118, letterSpacing: "-0.03em", lineHeight: 0.95 })}>
      <div style={{ color: C.red }}>STILL</div><div>UNKNOWN</div>
    </Appear>
    <Appear start={3.5} dur={0.3} style={abs(1032, lab)}>HOW THEY GOT THE PASSWORD</Appear>
  </AbsoluteFill>
);

export const S7: React.FC = () => {
  const card = (top: number, n: number, text: string, start: number) => (
    <Appear start={start} dur={0.4} x={-70} style={abs(top, { height: 150, background: C.panel, border: `2px solid ${C.line}`, borderRadius: 16, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 26, padding: "0 28px", fontWeight: 800, fontSize: 44, lineHeight: 1.1 })}>
      <div style={{ flex: "none", width: 72, height: 72, borderRadius: "50%", background: C.cy, color: C.ground, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 900 }}>{n}</div>
      <div>{text}</div>
    </Appear>
  );
  return (
    <AbsoluteFill style={root}>
      <Appear start={0} dur={0.35} y={30} style={{ ...hd, top: 320, fontSize: 110, color: C.cy }}>DO THIS</Appear>
      {card(520, 1, "Find your old accounts", 0.7)}
      {card(696, 2, "Switch off what nobody uses", 2.2)}
      {card(872, 3, "Turn on a second step", 4.45)}
      <Appear start={3.2} dur={0.3} style={abs(1046, { ...lab, fontSize: 28 })}>Our advice, not Colonial's</Appear>
    </AbsoluteFill>
  );
};
