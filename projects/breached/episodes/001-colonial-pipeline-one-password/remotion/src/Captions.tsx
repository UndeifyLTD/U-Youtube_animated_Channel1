import React from "react";
import { Appear, FPS, inter, useT } from "./kit";

// [text, start s, end s] from the narration's word timings
export const GROUPS: [string, number, number][] = [
  ["One password", 0.1, 0.8], ["got hackers into", 0.8, 2.0], ["Colonial Pipeline", 2.0, 3.44],
  ["Not a weak one", 3.44, 4.8], ["The CEO told the Senate", 4.8, 6.72], ["it was complicated", 6.72, 8.0], ["Not “Colonial123”", 8.0, 10.08],
  ["It belonged to", 10.08, 10.88], ["an old VPN account", 10.88, 12.88], ["Nobody used it anymore", 12.88, 14.88], ["It was still switched on", 14.88, 16.4],
  ["And it had one lock", 16.4, 17.92], ["A password.", 17.92, 18.72], ["Nothing else.", 18.72, 19.68],
  ["The earliest sign", 19.68, 20.8], ["of the attackers inside", 20.8, 22.56], ["April 29, 2021", 22.56, 25.12],
  ["At the hearing,", 25.12, 26.08], ["the CEO said the company", 26.08, 27.76], ["still didn’t know how they", 27.76, 28.96], ["got that password.", 28.96, 30.16],
  ["So check your own", 30.16, 31.2], ["old accounts.", 31.2, 32.4], ["Switch off", 32.4, 33.12], ["what nobody uses.", 33.12, 34.72], ["Turn on a second step", 34.72, 36.0], ["for the rest.", 36.0, 36.91],
];

export const Captions: React.FC = () => {
  const t = useT();
  const g = GROUPS.find(([, s, e]) => t >= s && t < e);
  if (!g) return null;
  return (
    <div style={{ position: "absolute", left: 130, width: 650, top: 1080, height: 150, display: "flex", alignItems: "flex-end", justifyContent: "center", textAlign: "center" }}>
      <Appear key={g[0]} start={g[1]} dur={0.1} y={14}>
        <span style={{ display: "block", fontFamily: inter, fontWeight: 900, fontSize: 56, lineHeight: 1.08, color: "#fff", textShadow: "0 3px 14px rgba(0,0,0,.85)" }}>{g[0]}</span>
      </Appear>
    </div>
  );
};
export const _fps = FPS;
