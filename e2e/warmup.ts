import type { FullConfig } from "@playwright/test";

// Every public page, so a spec can sweep them all.
export const PAGES = [
  "/",
  "/projects",
  "/projects/sobat-ps",
  "/experience",
  "/skills",
  "/education",
  "/contact",
  "/components",
  "/cv/unavailable",
];

// Global setup. A cold `next dev` compiles each route on its first request (4–8 s, past expect's 5 s), so parallel
// specs used to time out at random. Compile every route once before any spec runs. A deployed Worker needs none of this.
export default async function warmup(config: FullConfig) {
  if (process.env.BASE_URL) return;
  const { baseURL } = config.projects[0].use;
  await Promise.all(
    [...PAGES, "/cv", "/not-a-page"].map(async (path) =>
      (await fetch(new URL(path, baseURL))).arrayBuffer(),
    ),
  );
}
