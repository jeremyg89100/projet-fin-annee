import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      {
        // Tout import de "…/generated/prisma/client.js" est redirigé vers le faux client
        find: /^(\.\.?\/)+generated\/prisma\/client\.js$/,
        replacement: fileURLToPath(
          new URL("./src/test/mocks/prismaClient.ts", import.meta.url),
        ),
      },
    ],
  },
  test: {
    environment: "node",
    env: { NODE_ENV: "test" },
    include: ["src/test/**/*.test.ts"],
  },
});
