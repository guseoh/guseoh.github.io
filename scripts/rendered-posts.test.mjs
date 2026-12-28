import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { auditRenderedPosts, inspectArticleBody } from "./rendered-posts.mjs";

const page = (body) => `<article class="post"><h1>제목</h1><div class="post__content">${body}</div><footer>이전 글</footer></article>`;

assert.equal(inspectArticleBody(page("<p>본문</p>")), "ok");
assert.equal(inspectArticleBody(page('<img src="/a.webp" alt="도식">')), "ok");
assert.equal(inspectArticleBody(page("")), "empty");
assert.equal(inspectArticleBody(page("\n <!-- 주석 --> \n")), "empty");
assert.equal(inspectArticleBody('<div data-astro-cid-x class="wide post__content"></div>'), "empty");
assert.equal(inspectArticleBody('<div class="post__content-note"></div>'), "missing");

const root = await mkdtemp(path.join(os.tmpdir(), "blog-rendered-posts-"));
try {
  const write = async (relative, contents) => {
    const file = path.join(root, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, contents);
  };
  const post = (relative, frontmatter = "") =>
    write("src/content/blog/" + relative, `---\ntitle: "글"\n${frontmatter}---\n\n[[없는 글]]\n`);

  await post("DB/My Post.md");
  await write("dist/blog/db/my-post/index.html", page("<p>본문</p>"));
  await post("custom.md", 'slug: "/blog/java/custom/"\n');
  await write("dist/blog/java/custom/index.html", page("<p>본문</p>"));
  // Never published, so a render error there must not fail the build.
  await post("draft.md", "draft: true # 작성 중\n");
  await post("ui-preview/fixture.md");
  await post("_template.md");
  assert.deepEqual(await auditRenderedPosts(root), { checked: 2, failures: [] });

  await post("jpa/broken.md", "draft: false\n");
  await write("dist/blog/jpa/broken/index.html", page(""));
  await post("jpa/absent.md");
  await post("jpa/markup.md");
  await write("dist/blog/jpa/markup/index.html", "<article></article>");
  const { checked, failures } = await auditRenderedPosts(root);
  assert.equal(checked, 5);
  assert.equal(failures.length, 3);
  const failureFor = (name) => failures.find((failure) => failure.startsWith(path.join("src/content/blog/jpa", name)));
  assert.match(failureFor("broken.md"), /empty article body/);
  assert.match(failureFor("absent.md"), /missing published page/);
  assert.match(failureFor("markup.md"), /no \.post__content/);
} finally {
  await rm(root, { recursive: true, force: true });
}

// The audit only protects deploys while the build script runs it. --force keeps
// Astro from reusing a cached entry whose wikilink targets have since changed.
const { scripts } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
assert.match(scripts.build, /^astro build --force && node scripts\/audit-rendered-posts\.mjs(?: &&|$)/);

console.log("[rendered-posts] empty, missing, draft and fixture handling passed.");
