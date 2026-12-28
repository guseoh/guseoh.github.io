import { getSearchMatchRanges } from "../utils/search";

// Highlight the phrase or its literal terms without changing source offsets.
// Shared by the search page and the Ctrl/⌘+K dialog.
export function appendHighlightedText(parent: HTMLElement, text: string, query: string) {
  let position = 0;
  for (const { start, end } of getSearchMatchRanges(text, query)) {
    if (start > position) parent.append(document.createTextNode(text.slice(position, start)));
    const mark = document.createElement("mark");
    mark.textContent = text.slice(start, end);
    parent.append(mark);
    position = end;
  }
  if (position < text.length) parent.append(document.createTextNode(text.slice(position)));
}
