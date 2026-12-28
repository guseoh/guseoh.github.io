// Taxonomy normalization is a public archive URL contract.
export function normalizeTaxonomySlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Resolve a raw tag to its canonical route slug, including registered aliases. */
export function createTagSlugResolver(metadata: readonly { slug: string; aliases?: readonly string[] }[]) {
  const aliases = new Map<string, string>();
  for (const entry of metadata) {
    aliases.set(entry.slug, entry.slug);
    for (const alias of entry.aliases ?? []) aliases.set(normalizeTaxonomySlug(alias), entry.slug);
  }
  return (value: string) => {
    const slug = normalizeTaxonomySlug(value);
    return aliases.get(slug) ?? slug;
  };
}
