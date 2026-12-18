const forwardLookingPattern = /(다음 글에서|다음 글로|다음번에|뒤의 글에서|이후 글에서|후속 글에서)/;
const titlePrefixPattern = /^\[[^\]]+\]\s*/;
const markdownLinkPattern = /!?\[[^\]]*\]\(\s*(https?:\/\/[^)\s]+)[^)]*\)/g;
const forbiddenReferenceHosts = [
  "wikipedia.org",
  "namu.wiki",
  "wikidocs.net"
];

export function findContentStyleIssues(source) {
  const lines = source.split(/\r?\n/);
  const frontmatterEnd = findFrontmatterEnd(lines);
  const contentStart = frontmatterEnd >= 0 ? frontmatterEnd + 1 : 0;
  const issues = [];
  let fence = null;

  checkTitlePrefix(lines, frontmatterEnd, issues);

  for (let index = contentStart; index < lines.length; index += 1) {
    const line = lines[index];
    const lineNumber = index + 1;
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})(.*)$/);

    if (fence) {
      if (isClosingFence(line, fence)) {
        fence = null;
      }
      continue;
    }

    if (fenceMatch) {
      const marker = fenceMatch[1];
      fence = { character: marker[0], length: marker.length };
      continue;
    }

    if (forwardLookingPattern.test(line)) {
      issues.push(issue(lineNumber, "forward-looking", "후속 글을 예고하는 문장은 본문에 사용하지 않습니다."));
    }

    checkLinks(line, lineNumber, issues);
  }

  if (fence) {
    issues.push(issue(lines.length, "code-fence-close", "닫히지 않은 코드 펜스가 있습니다."));
  }


  return issues;
}

function findFrontmatterEnd(lines) {
  if (lines[0]?.trim() !== "---") return -1;
  return lines.findIndex((line, index) => index > 0 && line.trim() === "---");
}

function readFrontmatterScalar(lines, frontmatterEnd, key) {
  if (frontmatterEnd < 0) return "";
  const pattern = new RegExp(`^${key}:\\s*(.*)$`);
  for (let index = 1; index < frontmatterEnd; index += 1) {
    const match = lines[index].match(pattern);
    if (match) return match[1].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return "";
}

function checkTitlePrefix(lines, frontmatterEnd, issues) {
  const title = readFrontmatterScalar(lines, frontmatterEnd, "title");
  if (titlePrefixPattern.test(title)) {
    issues.push(issue(2, "title-prefix", "제목에는 카테고리 접두사를 사용하지 않습니다."));
  }
}

function isClosingFence(line, fence) {
  const pattern = new RegExp(`^\\s*${escapeRegExp(fence.character)}{${fence.length},}\\s*$`);
  return pattern.test(line);
}

function checkLinks(line, lineNumber, issues) {
  markdownLinkPattern.lastIndex = 0;
  for (const match of line.matchAll(markdownLinkPattern)) {
    const host = safeHost(match[1]);
    if (host && forbiddenReferenceHosts.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
      issues.push(issue(lineNumber, "forbidden-source", `참고 자료로 사용하지 않는 출처입니다: ${host}`));
    }
  }


}

function safeHost(value) {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function issue(line, rule, message) {
  return { line, rule, message };
}
