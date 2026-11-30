// Renders an SVG social card to PNG with bundled Pretendard fonts.
// Rendering must not depend on system fonts: the CI runner (Ubuntu) has no
// Korean font, which previously turned every Hangul glyph into a box.
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

const FONT_DIR = path.resolve("node_modules/pretendard/dist/public/static");
const FONT_FILES = ["Regular", "Medium", "SemiBold", "Bold", "ExtraBold", "Black"]
  .map((weight) => path.join(FONT_DIR, `Pretendard-${weight}.otf`));

export async function renderOgPng(svg: string): Promise<Uint8Array<ArrayBuffer>> {
  const rendered = new Resvg(svg, {
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: "Pretendard" }
  }).render().asPng();
  // resvg output is uncompressed; recompress to keep cards small.
  return new Uint8Array(await sharp(rendered).png({ compressionLevel: 9 }).toBuffer());
}
