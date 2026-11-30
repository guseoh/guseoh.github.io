import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tagsPath = path.join(rootDir, "src", "data", "tags.json");
const tags = JSON.parse(await readFile(tagsPath, "utf8"));
const failures = [];
const canonical = new Map();
const aliases = new Map();

for (const [index, entry] of tags.entries()) {
  const label = `tags.json[${index}]`;
  const slug = normalize(entry.slug ?? "");

  if (!slug || slug !== entry.slug) {
    failures.push(`${label}: slug는 정규화된 값이어야 합니다: ${entry.slug ?? ""}`);
    continue;
  }

  if (!entry.name?.trim()) failures.push(`${label}: name이 필요합니다.`);
  if (canonical.has(slug)) failures.push(`${label}: 중복 slug입니다: ${slug}`);
  canonical.set(slug, entry);

  for (const rawAlias of entry.aliases ?? []) {
    const alias = normalize(rawAlias);
    if (!alias) {
      failures.push(`${label}: 빈 alias를 사용할 수 없습니다.`);
      continue;
    }
    if (aliases.has(alias) || canonical.has(alias)) {
      failures.push(`${label}: alias가 다른 slug 또는 alias와 충돌합니다: ${alias}`);
    }
    aliases.set(alias, slug);
  }
}

if (failures.length > 0) {
  failures.forEach((failure) => console.error(`[tag:check] ${failure}`));
  console.error(`Tag metadata check failed with ${failures.length} issue(s).`);
  process.exit(1);
}

console.log(`Tag metadata check passed for ${tags.length} tag definition(s).`);

function normalize(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
