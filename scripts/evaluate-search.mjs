import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { performance } from "node:perf_hooks";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { sortSearchResults } from "../src/utils/searchRanking.ts";

const indexPath = process.argv[2] ?? "dist/search-index.json";
const posts = JSON.parse(readFileSync(indexPath, "utf8"));
const cases = JSON.parse(readFileSync(new URL("./search-evaluation.json", import.meta.url), "utf8"));
if (!posts.length) throw new Error("Build the blog before running the evaluation.");

export function evaluate(ranker, corpus) {
  const rows = cases.map(({ query, relevant, kind }) => {
    const results = ranker(corpus, query).map(({ post }) => post.slug);
    const missingCorpus = relevant.length > 0 && !relevant.some((slug) => corpus.some((post) => post.slug === slug));
    const position = results.findIndex((slug) => relevant.includes(slug));
    return { query, kind, expected: relevant, top3: results.slice(0, 3), hits: results.length, rank: position < 0 ? null : position + 1, missingCorpus };
  });
  const positive = rows.filter((row) => row.expected.length && !row.missingCorpus);
  const negative = rows.filter((row) => !row.expected.length);
  return {
    total: rows.length,
    positive: positive.length,
    top1: positive.filter((row) => row.rank === 1).length,
    top3: positive.filter((row) => row.rank !== null && row.rank <= 3).length,
    positiveNoResults: positive.filter((row) => row.hits === 0).length,
    negative: negative.length,
    negativeNoResults: negative.filter((row) => row.hits === 0).length,
    absentExpectedPosts: rows.filter((row) => row.missingCorpus).map((row) => row.query),
    rows
  };
}

const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1];
const round = (n) => Number(n.toFixed(3));
function synthetic(count) {
  return Array.from({ length: count }, (_, i) => {
    const source = posts[i % posts.length];
    return { ...source, slug: `${source.slug}-synthetic-${i}`, url: `/synthetic/${i}/`, title: `${source.title} ${i}` };
  });
}
function benchmark(ranker, corpus) {
  const json = JSON.stringify(corpus);
  const parse = [], cold = [], search = [];
  // Throughput of JSON parse and ranking only; browser DOM, debounce, network
  // and real distribution of future articles are measured/reported separately.
  for (let i = 0; i < 2; i++) for (const query of cases) ranker(corpus, query.query);
  for (let i = 0; i < 10; i++) {
    let start = performance.now(); const fresh = JSON.parse(json); parse.push(performance.now() - start);
    start = performance.now(); ranker(fresh, "JPA @ManyToOne"); cold.push(performance.now() - start);
    for (const { query } of cases) {
      start = performance.now(); ranker(corpus, query); search.push(performance.now() - start);
    }
  }
  return {
    posts: corpus.length, rawBytes: Buffer.byteLength(json), gzipBytes: gzipSync(json).length,
    parseMedianMs: round(percentile(parse, .5)), parseP95Ms: round(percentile(parse, .95)),
    coldRankMedianMs: round(percentile(cold, .5)), coldRankP95Ms: round(percentile(cold, .95)),
    rankMedianMs: round(percentile(search, .5)), rankP95Ms: round(percentile(search, .95))
  };
}

const corpora = [posts, synthetic(100), synthetic(500)];
const current = { quality: evaluate(sortSearchResults, posts), performance: corpora.map((corpus) => benchmark(sortSearchResults, corpus)) };
// Optional baseline: a separately preserved pure ranking module, not part of production.
const baselinePath = process.argv[3];
const baseline = baselinePath ? await import(pathToFileURL(resolve(baselinePath)).href) : null;
const report = { current, ...(baseline ? { baseline: { quality: evaluate(baseline.sortSearchResults, posts), performance: corpora.map((corpus) => benchmark(baseline.sortSearchResults, corpus)) } } : {}) };
const json = JSON.stringify(report, null, 2) + "\n";
if (process.argv[4]) writeFileSync(process.argv[4], json, "utf8");
else console.log(json);
