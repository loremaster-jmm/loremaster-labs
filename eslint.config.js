/*
  eslint.config.js
  What this file is: settings for ESLint, the tool that checks JavaScript for
  likely mistakes (unused variables, typos in names, and so on).
  Why this shape: ESLint "flat config", the current standard format.
*/
import js from "@eslint/js";
import globals from "globals";

export default [
  // Never check installed packages or generated files
  { ignores: ["node_modules/", "dist/", ".wrangler/"] },

  // Start from ESLint's recommended rules
  js.configs.recommended,

  // Browser code: apps run as plain ES modules in the phone's browser
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      // Why: an unused variable is usually a typo or leftover; allow _names on purpose
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      // Why: === avoids JavaScript's surprising loose comparisons
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
    },
  },

  // Server code runs on the hosting platform's worker runtime
  {
    files: ["worker/**/*.js", "projects/*/worker/**/*.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },

  // Config and tool scripts run in Node, not the browser
  {
    files: ["*.config.js", "scripts/**/*.js"],
    languageOptions: { globals: { ...globals.node } },
  },
];
