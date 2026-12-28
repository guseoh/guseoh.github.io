export type CategoryQuestion = { question: string; postSlug: string };
export type CategoryQuestionGroup = { categorySlug: string; questions: CategoryQuestion[] };
export type PublishedQuestionTarget = { slug: string; categorySlug: string };

/** Validate against canonical public posts only, never aliases, drafts or UI fixtures. */
export function validateCategoryQuestions(config: unknown, published: readonly PublishedQuestionTarget[]): string[] {
  if (!Array.isArray(config)) return ["category-questions.json은 배열이어야 합니다."];
  const errors: string[] = [];
  const posts = new Map(published.map((post) => [post.slug, post]));
  const categories = new Set<string>();
  const selectedPosts = new Set<string>();
  for (const group of config) {
    if (!group || typeof group.categorySlug !== "string" || !group.categorySlug.trim()
      || !Array.isArray(group.questions) || !group.questions.length) {
      errors.push("설정에는 카테고리 slug와 비어 있지 않은 질문 목록이 필요합니다.");
      continue;
    }
    const category: string = group.categorySlug;
    if (categories.has(category)) errors.push(`중복 카테고리: ${category}`);
    categories.add(category);
    if (!published.some((post) => post.categorySlug === category)) errors.push(`공개 글이 없는 카테고리: ${category}`);
    const labels = new Set<string>();
    for (const item of group.questions) {
      if (!item || typeof item.question !== "string" || !item.question.trim()
        || typeof item.postSlug !== "string" || !item.postSlug.trim()) {
        errors.push(`${category}: 질문과 공개 글 slug가 필요합니다.`);
        continue;
      }
      const label = item.question.trim().replace(/\s+/g, " ").toLowerCase();
      if (labels.has(label)) errors.push(`${category}: 중복 질문 ${item.question}`);
      labels.add(label);
      const slug: string = item.postSlug;
      if (selectedPosts.has(slug)) errors.push(`중복 질문 대상 글: ${slug}`);
      selectedPosts.add(slug);
      const target = posts.get(slug);
      if (!target) errors.push(`${category}: 공개되지 않았거나 존재하지 않는 canonical slug: ${slug}`);
      else if (target.categorySlug !== category) errors.push(`${category}: 다른 카테고리의 글 ${slug} (${target.categorySlug})`);
    }
  }
  return errors;
}

/** Curated order is intentional; the uncurated list preserves its input order. */
export function partitionCategoryQuestions<T>(
  sortedPosts: readonly T[], questions: readonly CategoryQuestion[], getSlug: (post: T) => string
) {
  const postBySlug = new Map(sortedPosts.map((post) => [getSlug(post), post]));
  const selected = new Set<string>();
  const featured = questions.map(({ question, postSlug }) => {
    const post = postBySlug.get(postSlug);
    if (post === undefined || selected.has(postSlug)) throw new Error(`Invalid category question target: ${postSlug}`);
    selected.add(postSlug);
    return { question, post };
  });
  return { featured, remaining: sortedPosts.filter((post) => !selected.has(getSlug(post))) };
}
