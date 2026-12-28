import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

// Astro's glob loader finds posts with tinyglobby but filters dev watcher events with
// picomatch, and the two can read the same pattern differently. Resolve both from Astro
// so the test uses the versions the loader uses.
const require = createRequire(import.meta.url);
const astroRequire = createRequire(require.resolve("astro/package.json"));
const picomatch = astroRequire("picomatch");
const { glob } = astroRequire("tinyglobby");

const config = await readFile(new URL("../src/content.config.ts", import.meta.url), "utf8");
const pattern = config.match(/^\s*pattern:\s*"([^"]+)"/m)?.[1];
assert.ok(pattern, "src/content.config.ts에서 glob pattern을 찾을 수 없습니다.");

const isWatched = (entry) => picomatch.isMatch(entry, [pattern]);
assert.equal(isWatched("jpa/persistence-context.md"), true, `${pattern}: 게시글 수정이 dev 서버에 반영되지 않습니다.`);
assert.equal(isWatched("post.md"), true);
assert.equal(isWatched("_template.md"), false);
assert.equal(isWatched("jpa/_draft.md"), false);
assert.equal(isWatched("jpa/image.png"), false);

// The initial load and the watcher must select the same posts.
const cwd = new URL("../src/content/blog/", import.meta.url);
const list = (globPattern) => glob(globPattern, { cwd, expandDirectories: false });
const loaded = (await list(pattern)).sort();
const watched = (await list("**/*.md")).filter(isWatched).sort();
assert.ok(loaded.length > 0, "로드된 게시글이 없습니다.");
assert.deepEqual(watched, loaded);

console.log(`[content-glob] Passed for ${loaded.length} posts.`);
