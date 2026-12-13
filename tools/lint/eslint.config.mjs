// ESLint for the concatenated game script (tools/lint/lint.sh joins src/0*.js the way build.sh does, so names
// defined in one file and used in another are known). Only rules that catch real bugs: style is not checked.
import globals from 'globals';
export default [{
  files: ['**/*.js'],
  languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: { ...globals.browser } },
  linterOptions: { reportUnusedDisableDirectives: 'off' },
  rules: {
    'no-undef': 'error', 'no-dupe-keys': 'error', 'no-dupe-args': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error',
    'no-redeclare': 'error', 'no-self-assign': 'error', 'use-isnan': 'error', 'valid-typeof': 'error', 'no-unsafe-negation': 'error',
    'no-dupe-else-if': 'error', 'no-duplicate-case': 'error', 'no-func-assign': 'error', 'no-import-assign': 'error', 'no-obj-calls': 'error',
    'no-sparse-arrays': 'error', 'no-unexpected-multiline': 'error', 'getter-return': 'error', 'no-setter-return': 'error', 'for-direction': 'error',
  },
}];
