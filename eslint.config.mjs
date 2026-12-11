import js from '@eslint/js';
import { fixupConfigRules } from '@eslint/compat';
import { FlatCompat } from '@eslint/eslintrc';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import globals from 'globals';

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
  recommendedConfig: js.configs.recommended,
});

// eslint-config-airbnb still references these rules, which were removed from
// ESLint core. They are both already disabled, so dropping them is a no-op.
const dropRemovedRules = (configs) =>
  configs.map((config) => {
    if (!config.rules) return config;
    const {
      'valid-jsdoc': _validJsdoc,
      'require-jsdoc': _requireJsdoc,
      ...rules
    } = config.rules;
    return { ...config, rules };
  });

export default [
  {
    ignores: [
      'build/',
      'build/*.js',
      'dist/',
      'node_modules/',
      'src/azusa-player-mobile/',
      '.snapshots/',
      '*.min.js',
      // ytbi/bgutils; copied code doesnt need our eslinting
      'src/utils/bgutils/Constants.ts',
      'src/utils/mediafetch/ytbi.ts',
      'src/utils/mediafetch/ytpot.ts',
    ],
  },
  ...dropRemovedRules(
    fixupConfigRules(
      compat.extends(
        'airbnb',
        'plugin:@typescript-eslint/eslint-recommended',
        'plugin:import/typescript',
        'plugin:prettier/recommended',
      ),
    ),
  ),
  {
    plugins: {
      '@typescript-eslint': tseslint,
    },
    linterOptions: {
      // Match the legacy eslintrc behavior: don't report disable comments for
      // rules that are off or no longer exist.
      reportUnusedDisableDirectives: 'off',
    },
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
      'import/parsers': {
        '@typescript-eslint/parser': ['.ts', '.tsx'],
      },
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
        alias: {
          map: [
            ['@utils', './src/utils'],
            ['@contexts', './src/contexts'],
            ['@styles', './src/styles'],
            ['@objects', './src/objects'],
            ['@background', './src/background'],
            ['@components', './src/components'],
            ['@stores', './src/stores'],
            ['@hooks', './src/hooks'],
            ['@enums', './azusa-player-mobile/src/enums'],
            ['@APM', './azusa-player-mobile/src'],
          ],
          extensions: ['.ts', '.js', '.jsx', '.json', 'ts', 'tsx'],
        },
      },
    },
    rules: {
      'no-unused-expressions': 'off',
      // HACK: breaks youtubei.js
      'import/no-cycle': 'off',
      'prettier/prettier': ['error', { endOfLine: 'auto' }],
      'import/extensions': [
        'warn',
        {
          js: 'never',
          jsx: 'never',
          tsx: 'never',
          ts: 'never',
          // css imports (e.g. @applemusic-like-lyrics/core/style.css) must
          // keep their extension; without this the rule strips it and the
          // resolver throws on the unexported subpath.
          css: 'always',
        },
      ],
      'no-use-before-define': 'off',
      '@typescript-eslint/no-use-before-define': ['off'], // solves 'React' was used before it was defined
      'space-before-function-paren': 0,
      'react/prop-types': 0,
      'react/jsx-handler-names': 0,
      'react/jsx-fragments': 0,
      'react/no-unused-prop-types': 0,
      'no-console': 'off',
      'linebreak-style': 0,
      'operator-linebreak': 'off',
      'max-len': 'off',
      'react/jsx-filename-extension': [
        1,
        {
          extensions: ['.js', '.jsx', '.ts', '.tsx'],
        },
      ],
      // i dont think this works well with typescript...
      'react/require-default-props': 'off',
      'no-param-reassign': 'off',
      'consistent-return': 'off',
      // i use <<.
      'no-bitwise': 'off',
      // for the convenience to work with stupid async chrome API calls.
      'no-await-in-loop': 'off',
      'no-nested-ternary': 'off',
      'react/no-array-index-key': 'off',
      'react/jsx-props-no-spreading': 'off',
      'no-unused-vars': 'off',
      // `_`-prefixed args are intentionally unused (e.g. dummy props in
      // NumberField's SSRInitialFilled).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
      'no-shadow': 'off',
      '@typescript-eslint/no-shadow': ['error'],
    },
  },
];
