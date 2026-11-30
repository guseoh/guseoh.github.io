export const SITE = {
  title: "devjune.dev",
  description: "Java, Spring, JPA, HTTP와 인프라를 공부하고 프로젝트에서 검증한 내용을 축적하는 개인 기술 블로그",
  author: "오지훈",
  siteUrl: "https://guseoh.github.io",
  githubUrl: "https://github.com/guseoh",
  repositoryUrl: "https://github.com/guseoh/guseoh.github.io",
  repositoryName: "guseoh/guseoh.github.io",
  defaultOgImage: "/og-image.png",
  commentRepository: "guseoh/guseoh.github.io",
  comments: {
    // giscus (GitHub Discussions). Clearing categoryId falls back to Utterances. Values come
    // from https://giscus.app after enabling Discussions and installing the app.
    giscus: {
      repoId: "R_kgDORfWGxw",
      category: "Announcements",
      categoryId: "DIC_kwDORfWGx84DMSx_"
    }
  },
  // Cookie-less page view counts (https://www.goatcounter.com). Empty = off.
  analytics: {
    goatcounterCode: ""
  },
  // Ownership verification for search consoles. Empty = no meta tag.
  verification: {
    google: "",
    naver: ""
  },
  locale: "ko_KR",
  language: "ko"
} as const;

export const BLOG_LIMITS = {
  homePostLimit: 6,
  postsPerPage: 12,
  detailTagLimit: 8,
  postStaleMonths: 12
} as const;

export const CORE_TECH_TAGS = [
  "Java",
  "Spring Boot",
  "Spring Security",
  "Spring Data JPA",
  "MySQL",
  "Docker",
  "GitHub Actions",
  "AWS"
] as const;
