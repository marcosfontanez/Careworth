import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    name: "Retired social app effect-state exception",
    files: [
      "src/components/admin/campaign-create-form.tsx",
      "src/components/marketing/count-up.tsx",
      "src/components/marketing/download-access-panel.tsx",
      "src/components/marketing/home-demo-video.tsx",
      "src/components/marketing/reveal.tsx",
      "src/components/web-app/web-circle-start-discussion.tsx",
      "src/components/web-app/web-circles-index.tsx",
      "src/components/web-app/web-onboarding-wizard.tsx",
      "src/components/web-app/web-pulse-photo-viewer.tsx",
    ],
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
]);

export default eslintConfig;
