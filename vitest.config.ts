import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/(.*)$/, replacement: `${root}$1` },
      // `server-only` throws outside Next's server bundle; tests run plain Node.
      { find: /^server-only$/, replacement: `${root}tests/server-only-stub.ts` },
    ],
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"], environment: "node" } },
      // Talks to the linked Supabase project (reads, plus writes it cleans up). Run with `npm run test:db`.
      { extends: true, test: { name: "db", include: ["tests/db/**/*.test.ts"], environment: "node", testTimeout: 60_000, hookTimeout: 60_000 } },
    ],
  },
});
