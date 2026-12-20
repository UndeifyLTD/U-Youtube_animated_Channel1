import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

export const FPS = 30;
export const inter = loadInter("normal", { weights: ["400", "700", "800", "900"], subsets: ["latin"] }).fontFamily;
export const mono = loadMono("normal", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;

export const C = { ground: "#0a0d12", panel: "#121821", line: "#2a3442", ink: "#eaf0f6", dim: "#7a8797", red: "#ff4040", cy: "#5ad1c8" };

const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const useT = () => useCurrentFrame() / FPS;
export const prog = (t: number, start: number, dur: number) =>
  interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

export const Appear: React.FC<{
  start: number; dur?: number; x?: number; y?: number; s?: number; fade?: boolean; mul?: number;
  style?: React.CSSProperties; children?: React.ReactNode;
}> = ({ start, dur = 0.35, x = 0, y = 0, s = 1, fade = true, mul = 1, style, children }) => {
  const k = prog(useT(), start, dur);
  return (
    <div style={{ ...style, opacity: (fade ? k : 1) * mul, translate: `${x * (1 - k)}px ${y * (1 - k)}px`, scale: s + (1 - s) * k }}>
      {children}
    </div>
  );
};

export const hd: React.CSSProperties = { position: "absolute", left: 130, width: 760, fontFamily: inter, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 0.96, margin: 0 };
export const lab: React.CSSProperties = { fontFamily: mono, fontSize: 30, color: C.dim, letterSpacing: "0.08em" };
export const abs = (top: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: 130, width: 760, top, ...extra });
