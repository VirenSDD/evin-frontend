// Static analysis: errors only (ESLint recommended rules).
// The code in js/ is analysed as it is; the rules it breaks today are lowered
// to warnings so that it is left untouched, and stay noted as debt.
const js = require('@eslint/js');
const globals = require('globals');

// Each file in js/ is loaded with its own <script> tag and talks to the
// others through these global names.
const CROSS_FILE_GLOBALS = Object.fromEntries(
  [
    'Api',
    'Sonidos',
    'Animaciones',
    'Avatar',
    'showModal',
    'showSection',
    'resetearPermisos',
    'crearCartasMemoria',
    'crearTableroGrid',
    'iniciarRadarVisual',
    'iniciarDiferencias',
    'iniciarRasgos',
    'iniciarPuzzle',
  ].map((nombre) => [nombre, 'readonly']),
);

module.exports = [
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/'] },
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, Vue: 'readonly', ...CROSS_FILE_GLOBALS },
    },
    rules: {
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-unused-vars': 'warn',
      'no-empty': 'warn',
      'no-case-declarations': 'warn',
    },
  },
  {
    files: ['tests/**/*.js', '*.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
  },
  {
    // Test helper code that runs inside the page.
    files: ['tests/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
];
