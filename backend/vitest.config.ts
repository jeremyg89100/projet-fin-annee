<<<<<<< HEAD
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
=======
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97

export default defineConfig({
  resolve: {
    alias: [
      {
        // Tout import de "…/generated/prisma/client.js" est redirigé vers le faux client
        find: /^(\.\.?\/)+generated\/prisma\/client\.js$/,
<<<<<<< HEAD
        replacement: fileURLToPath(
          new URL("./src/test/mocks/prismaClient.ts", import.meta.url),
        ),
=======
        replacement: fileURLToPath(new URL('./src/test/mocks/prismaClient.ts', import.meta.url)),
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
      },
    ],
  },
  test: {
<<<<<<< HEAD
    environment: "node",
    include: ["src/test/**/*.test.ts"],
=======
    environment: 'node',
    include: ['src/test/**/*.test.ts'],
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
  },
});
