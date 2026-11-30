// Creates a draft post from src/content/blog/_template.md.
//
//   npm run new -- jpa/fetch-join "페치 조인은 왜 필요할까?"
//   npm run new -- jpa/fetch-join "제목" --category "JPA"
//
// The path decides the URL (/blog/jpa/fetch-join/). Without --category the
// category most used by other posts in the same folder is reused.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatPost } from "./format-posts.mjs";
import { getKoreaDateKey } from "./korea-date.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const blogDir = path.join(rootDir, "src", "content", "blog");

const args = process.argv.slice(2);
const categoryFlag = args.indexOf("--category");
const explicitCategory = categoryFlag >= 0 ? args.splice(categoryFlag, 2)[1] : undefined;
const [rawPath, title] = args;

if (!rawPath || !title) {
  console.error('사용법: npm run new -- <폴더/파일이름> "<제목>" [--category "<카테고리>"]');
  console.error('예시:   npm run new -- jpa/fetch-join "페치 조인은 왜 필요할까?"');
  process.exit(1);
}

const relative = rawPath.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/\.md$/i, "");
if (!/^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)+$/.test(relative)) {
  console.error(`경로는 "폴더/파일이름" 형태의 영문 소문자·숫자·하이픈이어야 합니다: ${rawPath}`);
  process.exit(1);
}

const target = path.join(blogDir, `${relative}.md`);
if (existsSync(target)) {
  console.error(`이미 있는 파일입니다: ${path.relative(rootDir, target)}`);
  process.exit(1);
}

const folder = path.dirname(target);
const category = explicitCategory ?? guessCategory(folder) ?? path.basename(folder);
const template = readFileSync(path.join(blogDir, "_template.md"), "utf8").replace(/\r\n/g, "\n");
const quote = (value) => JSON.stringify(value);

const content = template
  .replace(/^title: .*$/m, `title: ${quote(title)}`)
  .replace(/^date: .*$/m, `date: ${getKoreaDateKey()}`)
  .replace(/^category: .*$/m, `category: ${quote(category)}`);

mkdirSync(folder, { recursive: true });
writeFileSync(target, formatPost(content));

console.log(`초안을 만들었습니다: ${path.relative(rootDir, target).split(path.sep).join("/")}`);
console.log(`카테고리: ${category}${explicitCategory ? "" : " (같은 폴더의 글 기준, 바꾸려면 --category)"}`);
console.log(`미리보기: npm run dev 후 http://localhost:4321/blog/${relative}/`);
console.log("발행할 때 frontmatter의 draft: true 줄을 지우세요.");

function guessCategory(directory) {
  if (!existsSync(directory)) return undefined;
  const counts = new Map();
  for (const file of readdirSync(directory)) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;
    const source = readFileSync(path.join(directory, file), "utf8");
    const value = source.match(/^category:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}
