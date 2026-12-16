import { ImageResponse } from "next/og";
import { SITE_NAME } from "./site";

export const ogImageSize = { width: 1200, height: 630 };
export const ogImageContentType = "image/png";

const INK = "#0a0a0a";
const PAPER = "#fafafa";
const MUTED = "#737373";

export function renderOgCard({ kicker, title }: { kicker: string; title: string }): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: PAPER,
        color: INK,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36, fontWeight: 600 }}>
        <div style={{ width: 56, height: 56, borderRadius: 12, background: INK }} />
        {SITE_NAME}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 28, color: MUTED, textTransform: "uppercase", letterSpacing: 4 }}>{kicker}</div>
        <div style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.15, lineClamp: 3 }}>{title}</div>
      </div>
    </div>,
    ogImageSize,
  );
}
