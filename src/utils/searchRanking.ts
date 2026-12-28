export type SearchIndexItem = {
  title: string;
  description: string;
  category: string;
  tags: string[];
  series: string;
  date: string;
  updated?: string;
  slug: string;
  url: string;
  readingTime: string;
  bodyText: string;
  codeText: string;
  headings?: Array<{ id: string; text: string }>;
};

export type SearchMatch = { score: number; reasons: string[] };
export type SearchSort = "relevance" | "published" | "updated";

export function parseSearchSort(value: string | null): SearchSort {
  return value === "published" || value === "updated" ? value : "relevance";
}

export function normalizeSearchText(value: string) {
  // Indexed prose/code already have single spaces. Avoid replacing every
  // existing space while still collapsing runs and non-space whitespace.
  return value.trim().replace(/\s{2,}|[^\S ]/g, " ").toLowerCase();
}

function searchTerms(query: string) {
  return [...new Set(query.split(" ").filter(Boolean))];
}

// Whitespace separates terms; punctuation within an identifier (e.g. em.find,
// @ManyToOne, or C++) is literal. Korean partial matches remain substring-based.
function fieldCoverage(values: string[], terms: string[]) {
  return terms.filter((term) => values.some((value) => value.includes(term))).length;
}

// Index entries are immutable after loading. Keep normalized text in memory
// only, so repeated keystrokes do not lowercase/scan whitespace in every body
// again, and the delivered JSON does not duplicate the searchable fields.
function normalizePost(post: SearchIndexItem) {
  return {
    title: normalizeSearchText(post.title), description: normalizeSearchText(post.description),
    category: normalizeSearchText(post.category), series: normalizeSearchText(post.series),
    // buildSearchIndex has already flattened whitespace in these long fields.
    tags: post.tags.map(normalizeSearchText), code: post.codeText.toLowerCase(),
    body: post.bodyText.toLowerCase()
  };
}
const normalizedPosts = new WeakMap<SearchIndexItem, ReturnType<typeof normalizePost>>();
function normalizedPost(post: SearchIndexItem) {
  let fields = normalizedPosts.get(post);
  if (!fields) {
    fields = normalizePost(post);
    normalizedPosts.set(post, fields);
  }
  return fields;
}

function scoreNormalized(post: SearchIndexItem, query: string, terms: string[]): SearchMatch {
  if (!query) return { score: 0, reasons: [] };
  const { title, description, category, series, tags, code, body } = normalizedPost(post);
  // AND applies across the entire document, not independently to each field.
  if (fieldCoverage([title, description, category, series, ...tags, code, body], terms) !== terms.length) {
    return { score: 0, reasons: [] };
  }

  let score = 0;
  const reasons: string[] = [];
  const credit = (values: string[], weight: number, reason: string) => {
    const fraction = fieldCoverage(values, terms) / terms.length;
    if (!fraction) return;
    // Preserve the previous weights for whole phrases / single terms. Partial
    // coverage earns proportional credit without outweighing a phrase match
    // in the same field. Title tiers are evaluated separately below.
    score += values.some((value) => value.includes(query)) ? weight : weight * fraction * 0.75;
    reasons.push(reason);
  };
  credit([title], title === query ? 1000 : 650, title === query ? "제목과 정확히 일치" : "제목에서 일치");
  const matchedTags = post.tags.filter((_tag, index) => terms.some((term) => tags[index].includes(term)));
  if (matchedTags.length) credit(tags, 420 + matchedTags.length * 20, `태그 ${matchedTags.join(", ")}에서 일치`);
  credit([category], 320, `카테고리 ${post.category}에서 일치`);
  credit([series], 260, "시리즈에서 일치");
  credit([description], 160, "설명에서 일치");
  credit([code], 70, "코드에서 일치");
  credit([body], 40, "본문에서 일치");
  return { score, reasons };
}

export function scoreSearchItem(post: SearchIndexItem, rawQuery: string): SearchMatch {
  const query = normalizeSearchText(rawQuery);
  return scoreNormalized(post, query, searchTerms(query));
}

export function sortSearchResults(posts: SearchIndexItem[], rawQuery: string, sort: SearchSort = "relevance") {
  const query = normalizeSearchText(rawQuery);
  const terms = searchTerms(query);
  const titleTier = (post: SearchIndexItem) => {
    if (!query) return 0;
    const { title } = normalizedPost(post);
    return title === query ? 3 : title.includes(query) ? 2 : fieldCoverage([title], terms) === terms.length ? 1 : 0;
  };
  const publishedTime = (post: SearchIndexItem) => Date.parse(post.date);
  const updatedTime = (post: SearchIndexItem) => Date.parse(post.updated ?? post.date);
  return posts.map((post) => ({ post, match: scoreNormalized(post, query, terms) }))
    .filter(({ match }) => !query || match.score > 0)
    .sort((a, b) => {
      if (sort === "relevance" && query) {
        const tier = titleTier(b.post) - titleTier(a.post);
        if (tier) return tier;
        if (b.match.score !== a.match.score) return b.match.score - a.match.score;
      }
      // Blank relevance search is newest published first, just like the blog.
      // Explicit updated order uses publication date when updated is missing.
      const time = sort === "updated" || (sort === "relevance" && query) ? updatedTime : publishedTime;
      return time(b.post) - time(a.post)
        || publishedTime(b.post) - publishedTime(a.post)
        || (a.post.slug < b.post.slug ? -1 : a.post.slug > b.post.slug ? 1 : 0);
    });
}

function matchCandidates(rawQuery: string) {
  const phrase = rawQuery.trim().replace(/\s+/g, " ");
  const terms = [...new Set(phrase.split(" ").filter(Boolean))].sort((a, b) => b.length - a.length);
  return phrase ? [phrase, ...terms.filter((term) => term !== phrase)] : [];
}

/** Navigation-only metadata: headings and URLs do not affect ranking. */
export function getSearchTargetUrl(post: SearchIndexItem, rawQuery: string) {
  // Prefer the entire phrase, then the longest matching literal term. Do not
  // pass a disjoint AND query to the article's single-phrase find tool.
  const candidates = matchCandidates(rawQuery);
  if (!candidates.length) return post.url;
  const { body, code } = normalizedPost(post);
  for (const candidate of candidates) {
    const normalized = normalizeSearchText(candidate);
    const heading = post.headings?.find((entry) => normalizeSearchText(entry.text).includes(normalized));
    if (heading?.id) return post.url + "#" + encodeURIComponent(heading.id);
    if (candidate.length <= 120 && (body.includes(normalized) || code.includes(normalized))) {
      return post.url + "?find=" + encodeURIComponent(candidate);
    }
  }
  return post.url;
}

// Literal matching, with whitespace normalization and original source offsets.
// Every fragment is escaped before becoming a regular expression.
export function getSearchMatchRanges(text: string, rawQuery: string) {
  return literalMatchRanges(text, matchCandidates(rawQuery));
}

function literalMatchRanges(text: string, candidates: string[]) {
  if (!candidates.length) return [];
  const patterns = candidates.map((term) => term.split(" ")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"));
  return Array.from(text.matchAll(new RegExp(patterns.join("|"), "giu")), (match) => ({
    start: match.index!, end: match.index! + match[0].length
  }));
}

export function getSearchSnippet(post: SearchIndexItem, rawQuery: string) {
  const query = normalizeSearchText(rawQuery);
  const terms = searchTerms(query);
  if (!query) return { source: "description" as const, text: post.description };
  const fields = normalizedPost(post);
  const sources = [
    { source: "description" as const, text: post.description, normalized: fields.description },
    { source: "body" as const, text: post.bodyText, normalized: fields.body },
    { source: "code" as const, text: post.codeText, normalized: fields.code }
  ];
  const phraseSource = sources.find(({ normalized }) => normalized.includes(query));
  const best = phraseSource ?? sources.reduce((current, candidate) =>
    fieldCoverage([candidate.normalized], terms) > fieldCoverage([current.normalized], terms)
      ? candidate : current);
  return { source: best.source, text: best.source === "description" ? best.text : matchingExcerpt(best.text, phraseSource ? query : rawQuery) };
}

function matchingExcerpt(source: string, query: string) {
  // Prefer a phrase, even when an earlier paragraph contains only one term.
  // If no phrase exists, anchor the excerpt to the longest matching term.
  const match = matchCandidates(query).map((term) => literalMatchRanges(source, [term])[0]).find(Boolean);
  if (!match) return source.length > 280 ? source.slice(0, 280).trim() + "…" : source;
  let start = Math.max(0, match.start - 60);
  let end = Math.min(source.length, match.end + 100, start + 280);
  if (start > 0) {
    const space = source.indexOf(" ", start);
    if (space >= 0 && space < match.start) start = space + 1;
  }
  if (end < source.length) {
    const space = source.lastIndexOf(" ", end);
    if (space > match.end) end = space;
  }
  return (start > 0 ? "…" : "") + source.slice(start, end).trim() + (end < source.length ? "…" : "");
}
