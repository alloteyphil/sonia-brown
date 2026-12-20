import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Sonia Brown — Private Chef & Catering in Accra";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Link previews (WhatsApp, Instagram, iMessage) show this image, so lead with food.
const [plate, font] = await Promise.all([
  readFile(join(process.cwd(), "assets/og-plate.png")),
  readFile(join(process.cwd(), "node_modules/@fontsource/gabarito/files/gabarito-latin-800-normal.woff")),
]);
const plateSrc = `data:image/png;base64,${plate.toString("base64")}`;

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#7CC3EE", color: "#0B2239", fontFamily: "Gabarito" }}>
        <img src={plateSrc} alt="" width={680} height={680} style={{ position: "absolute", left: 655, top: -25 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 0 60px 68px" }}>
          <div style={{ fontSize: 40 }}>Sonia Brown</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 104, lineHeight: 0.95, letterSpacing: -2 }}>Cooked for</div>
            <div style={{ fontSize: 104, lineHeight: 0.95, letterSpacing: -2 }}>you, at your</div>
            <div style={{ fontSize: 104, lineHeight: 0.95, letterSpacing: -2 }}>table</div>
          </div>
          <div style={{ fontSize: 30 }}>Private chef &amp; catering in Accra</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Gabarito", data: font, weight: 800, style: "normal" }] },
  );
}
