import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  globalIgnores([
    ".next/**",
    ".next.pre-integration-build-backup/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "flutter_app/**",
    "public/**",
  ]),
]);
