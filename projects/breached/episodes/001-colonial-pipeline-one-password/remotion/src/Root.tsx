import React from "react";
import { Composition } from "remotion";
import { Ep001 } from "./Video";

export const RemotionRoot: React.FC = () => (
  <Composition id="Ep001" component={Ep001} durationInFrames={1108} fps={30} width={1080} height={1920} />
);
