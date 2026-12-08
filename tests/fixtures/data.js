// Builders of the API responses the tests use.
// The fields are the ones the EVIN backend returns (evin-backend,
// controllers in app/controllers/api/v1).

const ROLE_LABEL = { profesor: 'Profesor', tecnico: 'Técnico', padre: 'Familiar', alumno: 'Alumno' };

const NAMES = { profesor: 'Paula Profesora', tecnico: 'Teo Técnico', padre: 'Fermín Familiar', alumno: 'Alba Alumna' };

let nextId = 1000;

function user(role = 'profesor', overrides = {}) {
  return {
    id: { tecnico: 1, profesor: 2, padre: 3, alumno: 4 }[role],
    nombre: NAMES[role],
    email: `${role}@example.test`,
    rol: role,
    alumno_id: role === 'alumno' ? 41 : null,
    ...overrides,
  };
}

/** Response of /login, /register and PATCH /me. */
function session(role = 'profesor', overrides = {}) {
  return { token: `token-for-${role}`, user: user(role, overrides) };
}

const GAMES = [
  ['Encuentra las parejas', 'Memoria visual', 'Encuentra las dos cartas iguales.'],
  ['Recuerda las casillas', 'Memoria espacial', 'Memoriza las casillas iluminadas.'],
  ['Exploraciones', 'Recorridos visuales', 'Busca la figura objetivo en el tablero.'],
  ['Encuentra las diferencias', 'Discriminación visual', 'Compara las dos imágenes.'],
  ['Cierre visual', 'Reconocimiento de formas', 'Reconoce la forma completa.'],
  ['Puzzle', 'Percepción espacial', 'Recompón la ilustración.'],
];

function catalog() {
  return GAMES.map(([nombre, tipo, descripcion], i) => ({ id: i + 1, nombre, tipo, descripcion, nivel: 'Fácil' }));
}

function game(overrides = {}) {
  return { id: ++nextId, nombre: 'Juego nuevo', tipo: 'Prueba', descripcion: 'Descripción de prueba.', nivel: 'Fácil', ...overrides };
}

function student(overrides = {}) {
  return { id: ++nextId, nombre: 'Lucía Pérez', edad: 9, curso: '3º Primaria', dificultad: 'Fácil', progreso: 40, ...overrides };
}

function students() {
  return [
    student({ id: 41, nombre: 'Lucía Pérez', edad: 9, curso: '3º Primaria', dificultad: 'Fácil' }),
    student({ id: 42, nombre: 'Marcos Gil', edad: 11, curso: '5º Primaria', dificultad: 'Medio' }),
    student({ id: 43, nombre: 'Noa Ruiz', edad: 13, curso: '1º ESO', dificultad: 'Difícil' }),
  ];
}

function gameSession(overrides = {}) {
  return {
    id: ++nextId,
    alumno_id: 41,
    alumno_nombre: 'Lucía Pérez',
    juego_nombre: 'Exploraciones',
    aciertos: 8,
    intentos: 10,
    porcentaje: 80,
    fecha: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

function gameSessions() {
  return [
    gameSession({ id: 501, juego_nombre: 'Exploraciones', aciertos: 8, intentos: 10, porcentaje: 80, fecha: '2026-12-01T10:00:00.000Z' }),
    gameSession({ id: 502, juego_nombre: 'Puzzle', aciertos: 9, intentos: 18, porcentaje: 50, fecha: '2026-11-30T10:00:00.000Z' }),
  ];
}

function stats(overrides = {}) {
  return {
    sesiones_totales: 12,
    sesiones_semana: 3,
    ultima_sesion: '2026-12-01T10:00:00.000Z',
    juegos_practicados: 4,
    juego_favorito: 'Exploraciones',
    racha_dias: 5,
    tendencia: 'mejorando',
    ...overrides,
  };
}

function dashboard(overrides = {}) {
  return {
    total_alumnos: 7,
    total_sesiones: 53,
    sesiones_hoy: 4,
    sesiones_semana: 21,
    activos_semana: [
      { id: 41, nombre: 'Lucía Pérez', sesiones: 9 },
      { id: 42, nombre: 'Marcos Gil', sesiones: 6 },
    ],
    sin_sesiones: [{ id: 43, nombre: 'Noa Ruiz', curso: '1º ESO' }],
    juegos_populares: [
      { juego: 'Exploraciones', sesiones: 20 },
      { juego: 'Puzzle', sesiones: 12 },
      { juego: 'Cierre visual', sesiones: 5 },
    ],
    actividad_reciente: [
      { id: 501, alumno: 'Lucía Pérez', juego: 'Exploraciones', fecha: '2026-12-01T10:00:00.000Z', aciertos: 8, intentos: 10 },
      { id: 502, alumno: 'Marcos Gil', juego: 'Puzzle', fecha: '2026-11-30T10:00:00.000Z', aciertos: 9, intentos: 18 },
    ],
    tendencias: { mejorando: 3, empeorando: 1, estable: 2 },
    ...overrides,
  };
}

function accounts() {
  return [user('tecnico'), user('profesor'), user('padre'), user('alumno')];
}

module.exports = {
  ROLE_LABEL,
  user,
  session,
  catalog,
  game,
  student,
  students,
  gameSession,
  gameSessions,
  stats,
  dashboard,
  accounts,
};
