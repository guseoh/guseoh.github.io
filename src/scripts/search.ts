import { getSearchSnippet, getSearchTargetUrl, normalizeSearchText, parseSearchSort, scoreSearchItem, sortSearchResults, type SearchIndexItem, type SearchSort } from "../utils/search";
import { normalizeCategory } from "../utils/categories";
import { formatTagName, getTagHref, resolveTagSlug } from "../utils/tags";
import { formatPostDate } from "../utils/posts";
import { appendHighlightedText } from "./highlight";

type NavigationItem = {
  planned?: boolean;
  query?: string;
  slug: string;
  title: string;
  type: "category" | "tag" | "series" | "search" | "url";
};

type NavigationGroup = {
  items: NavigationItem[];
  slug: string;
  title: string;
};

const recentSearchKey = "guseo:recent-searches";
const recentSearchLimit = 5;
const collator = new Intl.Collator("ko-KR");

const form = document.querySelector("[data-search-form]");
const input = document.getElementById("search-page-input");
const categorySelect = document.querySelector("[data-search-category]");
const tagSelect = document.querySelector("[data-search-tag]");
const sortSelect = document.querySelector("[data-search-sort]");
const list = document.querySelector("[data-search-list]");
const meta = document.querySelector("[data-search-meta]");
const empty = document.querySelector("[data-search-empty]");
const status = document.getElementById("search-status");
const recent = document.querySelector("[data-search-recent]");
const recentList = document.querySelector("[data-search-recent-list]");
const recentClear = document.querySelector("[data-search-recent-clear]");
const navigationGroupsElement = document.getElementById("search-navigation-groups");

if (
  form instanceof HTMLFormElement &&
  input instanceof HTMLInputElement &&
  categorySelect instanceof HTMLSelectElement &&
  tagSelect instanceof HTMLSelectElement &&
  sortSelect instanceof HTMLSelectElement &&
  list instanceof HTMLElement &&
  meta instanceof HTMLElement &&
  empty instanceof HTMLElement
) {
  const params = new URLSearchParams(window.location.search);
  const activeGroup = params.get("group") ?? "";
  const navigationGroups = parseNavigationGroups(navigationGroupsElement);

  input.value = params.get("q") ?? "";
  sortSelect.value = parseSearchSort(params.get("sort"));
  form.setAttribute("aria-busy", "true");
  if (status) status.textContent = "검색 데이터를 불러오는 중입니다.";
  const initialCategory = params.get("category") ?? "";
  const initialTag = params.get("tag") ?? "";

  if (params.get("focus") === "1") {
    window.requestAnimationFrame(() => input.focus());
  }

  fetch("/search-index.json")
    .then((response) => {
      if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
      return response.json() as Promise<SearchIndexItem[]>;
    })
    .then((posts) => {
      form.setAttribute("aria-busy", "false");
      fillSelect(categorySelect, uniqueSorted(posts.map((post) => post.category)), initialCategory, "전체 카테고리");
      fillSelect(tagSelect, uniqueSorted(posts.flatMap((post) => post.tags)), initialTag, "전체 태그");

      let pendingInputRender: number | undefined;
      let composing = false;
      const render = () => {
        if (pendingInputRender !== undefined) {
          window.clearTimeout(pendingInputRender);
          pendingInputRender = undefined;
        }
        if (!composing) renderSearch(posts, navigationGroups, activeGroup);
      };
      const scheduleInputRender = () => {
        if (pendingInputRender !== undefined) window.clearTimeout(pendingInputRender);
        pendingInputRender = window.setTimeout(render, 120);
      };

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (composing) return;
        saveRecentSearch(input.value);
        renderRecentSearches();
        render();
      });
      input.addEventListener("compositionstart", () => {
        composing = true;
        if (pendingInputRender !== undefined) window.clearTimeout(pendingInputRender);
        pendingInputRender = undefined;
      });
      input.addEventListener("compositionend", () => {
        composing = false;
        scheduleInputRender();
      });
      input.addEventListener("input", (event) => {
        if (!composing && !(event instanceof InputEvent && event.isComposing)) scheduleInputRender();
      });
      categorySelect.addEventListener("change", render);
      tagSelect.addEventListener("change", render);
      sortSelect.addEventListener("change", render);

      renderRecentSearches();
      if (input.value.trim()) {
        saveRecentSearch(input.value);
        renderRecentSearches();
      }
      render();
    })
    .catch(() => {
      form.setAttribute("aria-busy", "false");
      meta.hidden = false;
      meta.textContent = "검색 데이터를 불러오지 못했습니다. 페이지를 새로고침해 다시 시도해 주세요.";
      empty.hidden = true;
      list.replaceChildren();
      list.removeAttribute("aria-busy");
      if (status) status.textContent = "현재 검색 결과를 표시할 수 없습니다.";
    });

  recentClear?.addEventListener("click", () => {
    writeRecentSearches([]);
    renderRecentSearches();
  });
}

function parseNavigationGroups(element: HTMLElement | null): NavigationGroup[] {
  if (!element?.textContent) return [];

  try {
    return JSON.parse(element.textContent) as NavigationGroup[];
  } catch {
    return [];
  }
}

function uniqueSorted(items: string[]) {
  return Array.from(new Set(items.filter(Boolean))).sort(collator.compare);
}

function fillSelect(select: HTMLSelectElement, values: string[], selectedValue: string, allLabel: string) {
  select.replaceChildren(new Option(allLabel, ""));
  for (const value of values) {
    select.append(new Option(value, value));
  }
  select.value = values.includes(selectedValue) ? selectedValue : "";
}

function normalizeSlug(value: string) {
  return normalizeSearchText(value)
    .replace(/[^a-z0-9가-힣]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function renderSearch(posts: SearchIndexItem[], navigationGroups: NavigationGroup[], activeGroup: string) {
  if (
    !(input instanceof HTMLInputElement) ||
    !(categorySelect instanceof HTMLSelectElement) ||
    !(tagSelect instanceof HTMLSelectElement) ||
    !(sortSelect instanceof HTMLSelectElement) ||
    !(list instanceof HTMLElement) ||
    !(meta instanceof HTMLElement) ||
    !(empty instanceof HTMLElement)
  ) {
    return;
  }

  const query = input.value.trim();
  const normalizedQuery = normalizeSearchText(query);
  const category = categorySelect.value;
  const tag = tagSelect.value;
  const group = navigationGroups.find((entry) => entry.slug === activeGroup);
  const groupFiltered = posts.filter((post) => {
    const matchesCategory = !category || post.category === category;
    const matchesTag = !tag || post.tags.includes(tag);
    const matchesGroup = !group || group.items.some((item) => {
      if (item.planned) return false;
      if (item.type === "category") return normalizeSlug(post.category) === item.slug;
      if (item.type === "tag") return post.tags.some((postTag) => normalizeSlug(postTag) === item.slug);
      if (item.type === "series") return normalizeSlug(post.series || "") === item.slug;
      if (item.type === "search") return scoreSearchItem(post, item.query || item.title).score > 0;

      return false;
    });

    return matchesCategory && matchesTag && matchesGroup;
  });
  const sort = parseSearchSort(sortSelect.value);
  const filtered = sortSearchResults(groupFiltered, normalizedQuery, sort);

  list.replaceChildren(...filtered.map(({ post, match }) => renderPost(post, match.reasons, query, sort)));
  list.removeAttribute("aria-busy");
  empty.hidden = filtered.length > 0;
  meta.hidden = false;
  meta.textContent = group ? `${group.title} 그룹 · 검색 결과 ${filtered.length}편` : `검색 결과 ${filtered.length}편`;

  if (status) {
    status.textContent = query || category || tag || group
      ? `검색 조건에 맞는 글 ${filtered.length}편을 찾았습니다.`
      : `전체 글 ${posts.length}편을 검색할 수 있습니다.`;
  }

  updateUrl(activeGroup);
}

// Same typography-first row markup as PostCard.astro.
function renderPost(post: SearchIndexItem, reasons: string[], query: string, sort: SearchSort) {
  const item = document.createElement("li");
  const article = document.createElement("article");
  article.className = "post-item";
  article.dataset.postSlug = post.slug;

  const head = document.createElement("div");
  head.className = "post-item__head";

  const heading = document.createElement("h2");
  heading.className = "post-item__title";
  const link = document.createElement("a");
  const jumpUrl = getSearchTargetUrl(post, query);
  link.href = jumpUrl;
  appendHighlightedText(link, post.title, query);
  heading.append(link);

  const displayedDate = new Date(sort === "updated" ? post.updated ?? post.date : post.date);
  const time = document.createElement("time");
  time.className = "post-item__date";
  time.dateTime = displayedDate.toISOString();
  const dateLabel = sort === "updated" ? (post.updated ? "수정 " : "작성 ") : "";
  time.textContent = dateLabel + formatPostDate(displayedDate);
  head.append(heading, time);

  const description = document.createElement("p");
  description.className = "post-item__description";
  const snippet = getSearchSnippet(post, query);
  description.dataset.searchSnippetSource = snippet.source;
  if (snippet.source !== "description") {
    const contextLabel = document.createElement("span");
    contextLabel.className = "search-result__context-label";
    contextLabel.textContent = snippet.source === "code" ? "코드 · " : "본문 · ";
    description.append(contextLabel);
  }
  appendHighlightedText(description, snippet.text, query);
  if (jumpUrl !== post.url) {
    const jump = document.createElement("a");
    jump.href = jumpUrl;
    jump.className = "search-result__jump";
    jump.textContent = jumpUrl.includes("#") ? "일치하는 소제목으로 이동" : "본문 검색 위치로 이동";
    description.append(" ", jump);
  }

  const foot = document.createElement("div");
  foot.className = "post-item__foot";

  const metaEl = document.createElement("p");
  metaEl.className = "post-item__meta";
  const categorySlug = normalizeCategory(post.category);
  const categoryLink = document.createElement("a");
  categoryLink.className = "post-item__category";
  categoryLink.href = `/categories/${categorySlug}/`;
  categoryLink.textContent = post.category;
  metaEl.append(categoryLink, separator(), textSpan(post.readingTime));
  foot.append(metaEl);

  const uniqueTags = post.tags.filter((tag) => resolveTagSlug(tag) !== categorySlug);
  if (uniqueTags.length > 0) {
    const tagList = document.createElement("ul");
    tagList.className = "post-item__tags";
    tagList.setAttribute("aria-label", "태그");
    for (const tag of uniqueTags.slice(0, 3)) {
      const tagItem = document.createElement("li");
      const tagLink = document.createElement("a");
      tagLink.href = getTagHref(tag);
      tagLink.textContent = `#${formatTagName(tag)}`;
      tagItem.append(tagLink);
      tagList.append(tagItem);
    }
    foot.append(tagList);
  }

  article.append(head, description, foot);

  if (reasons.length > 0) {
    const reasonList = document.createElement("ul");
    reasonList.className = "search-match-reasons";
    reasonList.setAttribute("aria-label", "검색 일치 이유");
    for (const reason of reasons.slice(0, 2)) {
      const reasonItem = document.createElement("li");
      reasonItem.textContent = reason;
      reasonList.append(reasonItem);
    }
    article.append(reasonList);
  }

  item.append(article);
  return item;
}

function textSpan(value: string) {
  const span = document.createElement("span");
  span.textContent = value;
  return span;
}

function separator() {
  const span = textSpan("·");
  span.setAttribute("aria-hidden", "true");
  return span;
}

function updateUrl(activeGroup: string) {
  if (!(input instanceof HTMLInputElement) || !(categorySelect instanceof HTMLSelectElement) || !(tagSelect instanceof HTMLSelectElement) || !(sortSelect instanceof HTMLSelectElement)) {
    return;
  }

  const nextParams = new URLSearchParams();
  const query = input.value.trim();

  if (activeGroup) nextParams.set("group", activeGroup);
  if (query) nextParams.set("q", query);
  if (categorySelect.value) nextParams.set("category", categorySelect.value);
  if (tagSelect.value) nextParams.set("tag", tagSelect.value);
  const sort = parseSearchSort(sortSelect.value);
  if (sort !== "relevance") nextParams.set("sort", sort);

  const nextUrl = `${window.location.pathname}${nextParams.toString() ? `?${nextParams}` : ""}`;
  window.history.replaceState(null, "", nextUrl);
}

function readRecentSearches() {
  try {
    const parsed = JSON.parse(localStorage.getItem(recentSearchKey) || "[]");
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(values: string[]) {
  try {
    localStorage.setItem(recentSearchKey, JSON.stringify(values.slice(0, recentSearchLimit)));
  } catch {
  }
}

function saveRecentSearch(value: string) {
  const query = value.trim();
  if (!query) return;

  const next = [query, ...readRecentSearches().filter((item) => normalizeSearchText(item) !== normalizeSearchText(query))];
  writeRecentSearches(next);
}

function renderRecentSearches() {
  if (!(recent instanceof HTMLElement) || !(recentList instanceof HTMLElement) || !(input instanceof HTMLInputElement)) return;

  const searches = readRecentSearches();
  recent.hidden = searches.length === 0;
  recentList.replaceChildren(...searches.map((query) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = query;
    button.addEventListener("click", () => {
      input.value = query;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    return button;
  }));
}
