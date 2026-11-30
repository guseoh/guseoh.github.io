import { normalizeSearchText } from "../utils/search";

// Appends `text` to `parent`, wrapping each case-insensitive match of `query`
// in <mark>. Shared by the search page and the Ctrl/⌘+K dialog.
export function appendHighlightedText(parent: HTMLElement, text: string, query: string) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    parent.append(document.createTextNode(text));
    return;
  }

  const lowerText = text.toLowerCase();
  let position = 0;

  while (position < text.length) {
    const index = lowerText.indexOf(normalizedQuery, position);
    if (index === -1) {
      parent.append(document.createTextNode(text.slice(position)));
      break;
    }

    if (index > position) {
      parent.append(document.createTextNode(text.slice(position, index)));
    }

    const mark = document.createElement("mark");
    mark.textContent = text.slice(index, index + normalizedQuery.length);
    parent.append(mark);
    position = index + normalizedQuery.length;
  }
}
