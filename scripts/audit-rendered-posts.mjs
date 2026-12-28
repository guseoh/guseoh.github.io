import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditRenderedPosts } from "./rendered-posts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { checked, failures } = await auditRenderedPosts(root);

if (failures.length) {
  failures.forEach((failure) => console.error("[render:audit] FAIL " + failure));
  process.exitCode = 1;
} else {
  console.log("[render:audit] " + checked + " published posts have a rendered article body");
}
