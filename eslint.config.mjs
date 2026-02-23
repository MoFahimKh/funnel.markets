import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';
import prettier from 'eslint-config-prettier'; // Import prettier config
import tailwindcss from 'eslint-plugin-tailwindcss'; // Import tailwindcss plugin
import unusedImports from 'eslint-plugin-unused-imports'; // Import unused-imports plugin

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  // Base Next.js configurations
  ...compat.extends('next/core-web-vitals', 'next/typescript'),

  // Tailwind CSS plugin configuration
  {
    files: ['**/*.{js,jsx,ts,tsx}'], // Apply to JS/TS/JSX/TSX files
    plugins: {
      tailwindcss: tailwindcss,
      'unused-imports': unusedImports, // Add unused-imports plugin
    },
    rules: {
      // Recommended rules for tailwindcss plugin
      'tailwindcss/no-custom-classname': 'warn', // Warns about custom classnames that might conflict with Tailwind
      'tailwindcss/classnames-order': 'error', // Enforces consistent order of Tailwind classes

      // Rules for unused imports
      'no-unused-vars': 'off', // Disable original no-unused-vars
      '@typescript-eslint/no-unused-vars': 'off', // Disable TypeScript's no-unused-vars, as unused-imports will handle it
      'unused-imports/no-unused-imports': 'error', // Enforce no unused imports
      'unused-imports/no-unused-vars': [
        // Enforce no unused variables (including those from imports)
        'warn',
        {
          vars: 'all',
          varsIgnorePattern: '^_', // Allows variables starting with '_' to be unused
          args: 'after-used',
          argsIgnorePattern: '^_', // Allows arguments starting with '_' to be unused
        },
      ],
    },
  },

  // Prettier configuration (must be last to override other formatting rules)
  prettier,

  // Custom rules or overrides (optional)
  {
    rules: {},
  },
];

export default eslintConfig;
