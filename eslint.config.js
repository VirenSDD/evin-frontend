// Análisis estático: solo errores (reglas recomendadas de ESLint).
// El código de js/ se analiza tal como está; las reglas que hoy incumple se
// rebajan a aviso para no tocarlo, y quedan apuntadas como deuda.
const js = require('@eslint/js');
const globals = require('globals');

// Cada fichero de js/ se carga con su propia etiqueta <script> y se comunica
// con los demás a través de estos nombres globales.
const GLOBALES_ENTRE_FICHEROS = Object.fromEntries(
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
      globals: { ...globals.browser, Vue: 'readonly', ...GLOBALES_ENTRE_FICHEROS },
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
    // Código de los ayudantes de las pruebas que se ejecuta dentro de la página.
    files: ['tests/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
];
