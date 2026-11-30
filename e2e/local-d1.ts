import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { test } from "@playwright/test";

const run = promisify(execFile);

// Writes to the local D1 that `next dev` also has open. A write that lands while the dev server reads fails with
// SQLITE_BUSY (wrangler sets no busy timeout), so retry that one error; anything else fails at once with wrangler's output.
// Call from beforeAll/afterAll only: it raises the running hook's timeout, since one wrangler call takes ~4 s.
export async function d1Local(sql: string) {
  test.setTimeout(90_000);
  for (let attempt = 1; ; attempt++) {
    try {
      await run("npx", [
        "wrangler",
        "d1",
        "execute",
        "DB",
        "--local",
        "--command",
        sql,
      ]);
      return;
    } catch (error) {
      const { stdout = "", stderr = "" } = error as {
        stdout?: string;
        stderr?: string;
      };
      const output = `${stdout}\n${stderr}`;
      if (attempt === 6 || !output.includes("SQLITE_BUSY"))
        throw new Error(`wrangler d1 execute failed: ${sql}\n${output}`);
      console.warn(`local D1 busy, retry ${attempt}/5: ${sql}`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}
