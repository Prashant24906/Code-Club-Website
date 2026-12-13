import nextConfig from "eslint-config-next";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

const eslintConfig = [
  ...nextConfig,
  {
    ignores: ["dist/**", ".next/**", "scripts/**", "debug.html", "debug2.html"],
  },
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
    },
  },
  firebaseRulesPlugin.configs["flat/recommended"],
];

export default eslintConfig;
