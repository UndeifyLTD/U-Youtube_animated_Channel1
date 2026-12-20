import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { Captions } from "./Captions";
import { S1, S2, S3, S4, S5, S6, S7 } from "./Scenes";

// scene boundaries in frames (30 fps), from the narration line lengths
const B = [0, 104, 305, 497, 594, 756, 908, 1108];
const scenes = [S1, S2, S3, S4, S5, S6, S7];

export const Ep001: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #131a24 0%, #0a0d12 70%)" }}>
    {scenes.map((Scene, i) => (
      <Sequence key={i} name={`S${i + 1}`} from={B[i]} durationInFrames={B[i + 1] - B[i]} layout="none">
        <Scene />
      </Sequence>
    ))}
    <Captions />
    <Audio src={staticFile("narration.wav")} />
  </AbsoluteFill>
);
