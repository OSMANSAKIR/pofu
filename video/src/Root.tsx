import React from "react";
import { Composition } from "remotion";
import { Promo, promoSchema } from "./Promo";
import TIMING from "./timing.json";
import PROPS from "../props/pofu.json";

export const Root: React.FC = () => (
  <Composition
    id="Promo"
    component={Promo}
    schema={promoSchema}
    durationInFrames={Math.round(TIMING.duration * TIMING.fps)}
    fps={TIMING.fps}
    width={1080}
    height={1920}
    defaultProps={PROPS as any}
  />
);
