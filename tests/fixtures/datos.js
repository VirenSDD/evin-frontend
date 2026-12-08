// Constructores de las respuestas de la API que usan las pruebas.
// Los campos son los que devuelve el backend de EVIN (evin-backend,
// controladores de app/controllers/api/v1).

const ETIQUETA_ROL = { profesor: 'Profesor', tecnico: 'Técnico', padre: 'Familiar', alumno: 'Alumno' };

const NOMBRES = { profesor: 'Paula Profesora', tecnico: 'Teo Técnico', padre: 'Fermín Familiar', alumno: 'Alba Alumna' };

let siguienteId = 1000;

function usuario(rol = 'profesor', cambios = {}) {
  return {
    id: { tecnico: 1, profesor: 2, padre: 3, alumno: 4 }[rol],
    nombre: NOMBRES[rol],
    email: `${rol}@example.test`,
    rol,
    alumno_id: rol === 'alumno' ? 41 : null,
    ...cambios,
  };
}

/** Respuesta de /login, /register y PATCH /me. */
function sesion(rol = 'profesor', cambios = {}) {
  return { token: `token-de-${rol}`, user: usuario(rol, cambios) };
}

const JUEGOS = [
  ['Encuentra las parejas', 'Memoria visual', 'Encuentra las dos cartas iguales.'],
  ['Recuerda las casillas', 'Memoria espacial', 'Memoriza las casillas iluminadas.'],
  ['Exploraciones', 'Recorridos visuales', 'Busca la figura objetivo en el tablero.'],
  ['Encuentra las diferencias', 'Discriminación visual', 'Compara las dos imágenes.'],
  ['Cierre visual', 'Reconocimiento de formas', 'Reconoce la forma completa.'],
  ['Puzzle', 'Percepción espacial', 'Recompón la ilustración.'],
];

function catalogo() {
  return JUEGOS.map(([nombre, tipo, descripcion], i) => ({ id: i + 1, nombre, tipo, descripcion, nivel: 'Fácil' }));
}

function juego(cambios = {}) {
  return { id: ++siguienteId, nombre: 'Juego nuevo', tipo: 'Prueba', descripcion: 'Descripción de prueba.', nivel: 'Fácil', ...cambios };
}

function alumno(cambios = {}) {
  return { id: ++siguienteId, nombre: 'Lucía Pérez', edad: 9, curso: '3º Primaria', dificultad: 'Fácil', progreso: 40, ...cambios };
}

function alumnos() {
  return [
    alumno({ id: 41, nombre: 'Lucía Pérez', edad: 9, curso: '3º Primaria', dificultad: 'Fácil' }),
    alumno({ id: 42, nombre: 'Marcos Gil', edad: 11, curso: '5º Primaria', dificultad: 'Medio' }),
    alumno({ id: 43, nombre: 'Noa Ruiz', edad: 13, curso: '1º ESO', dificultad: 'Difícil' }),
  ];
}

function sesionJuego(cambios = {}) {
  return {
    id: ++siguienteId,
    alumno_id: 41,
    alumno_nombre: 'Lucía Pérez',
    juego_nombre: 'Exploraciones',
    aciertos: 8,
    intentos: 10,
    porcentaje: 80,
    fecha: '2026-12-01T10:00:00.000Z',
    ...cambios,
  };
}

function sesionesJuego() {
  return [
    sesionJuego({ id: 501, juego_nombre: 'Exploraciones', aciertos: 8, intentos: 10, porcentaje: 80, fecha: '2026-12-01T10:00:00.000Z' }),
    sesionJuego({ id: 502, juego_nombre: 'Puzzle', aciertos: 9, intentos: 18, porcentaje: 50, fecha: '2026-11-30T10:00:00.000Z' }),
  ];
}

function estadisticas(cambios = {}) {
  return {
    sesiones_totales: 12,
    sesiones_semana: 3,
    ultima_sesion: '2026-12-01T10:00:00.000Z',
    juegos_practicados: 4,
    juego_favorito: 'Exploraciones',
    racha_dias: 5,
    tendencia: 'mejorando',
    ...cambios,
  };
}

function dashboard(cambios = {}) {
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
    ...cambios,
  };
}

function cuentas() {
  return [usuario('tecnico'), usuario('profesor'), usuario('padre'), usuario('alumno')];
}

module.exports = {
  ETIQUETA_ROL,
  usuario,
  sesion,
  catalogo,
  juego,
  alumno,
  alumnos,
  sesionJuego,
  sesionesJuego,
  estadisticas,
  dashboard,
  cuentas,
};
