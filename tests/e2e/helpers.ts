import type { Page } from "@playwright/test";

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** Persist a theme choice before any page script runs. */
export async function useTheme(page: Page, theme: Theme): Promise<void> {
  await page.addInitScript((value) => {
    try {
      localStorage.setItem("theme", value);
    } catch {
      // Storage can be unavailable in hardened browsers; the page falls back to system.
    }
  }, theme);
}

/** Representative public routes that every layout change must keep working. */
export const KEY_ROUTES = [
  "/",
  "/blog/",
  "/search/?q=JPA",
  "/categories/",
  "/categories/jpa/",
  "/categories/spring-security/",
  "/tags/",
  "/series/",
  "/about/",
  "/blog/jpa/persistence-context/",
  "/blog/security/basic1/"
] as const;

export const ARTICLE = "/blog/jpa/persistence-context/";
