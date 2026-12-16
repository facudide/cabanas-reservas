const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      // El next del error handler se declara aunque no se use
      "no-unused-vars": ["error", { argsIgnorePattern: "^next$" }],
    },
  },
  { ignores: ["node_modules/"] },
];
