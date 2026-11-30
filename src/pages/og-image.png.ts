import type { APIContext } from "astro";
import { readFile } from "node:fs/promises";
import { renderOgPng } from "../utils/renderOgPng";

export async function GET(_context: APIContext) {
  // The original public SVG remains available for backward compatibility.
  const png = await renderOgPng(await readFile("public/og-image.svg", "utf8"));
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
