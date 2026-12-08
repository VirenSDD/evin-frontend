# EVIN — Frontend

**Demo en producción:** [evin.click](https://evin.click) · **Backend (API):** [evin-backend](https://github.com/anyellow93/evin-backend)

EVIN es una plataforma web para la **estimulación visual y el aprendizaje personalizado** de alumnado con necesidades educativas específicas. Los docentes gestionan contenidos y siguen el progreso de cada alumno. El alumnado trabaja con una interfaz accesible, diseñada según los criterios **WCAG 2.1**.

Es mi **Proyecto Fin de Grado** de Ingeniería Informática (UNED), calificado con **Matrícula de Honor**. Lo sigo desarrollando y está publicado en producción.

Este repositorio contiene el **frontend**: una aplicación en HTML, CSS y JavaScript que usa **componentes de Vue 3** y consume la API REST del backend en Ruby on Rails.



---

## Funcionalidades

- Inicio de sesión contra la API (Devise + JWT)
- Vistas diferenciadas para **docente** y **alumno**
- Panel del docente para gestionar contenidos y ver el progreso del alumnado
- Actividades interactivas de estimulación visual (por ejemplo, puzzle y carrusel)
- **Interfaz accesible y responsive** (WCAG 2.1): contraste, navegación por teclado y tamaños adaptables
- Optimizada con **PageSpeed Insights** (rendimiento y SEO)

---

## Stack técnico

| Parte | Tecnología |
|---|---|
| Estructura | HTML5 semántico |
| Estilos | CSS3, diseño responsive |
| Lógica | JavaScript (ES6+) con **componentes Vue 3** |
| Comunicación | API REST (JSON) + JWT |
| Backend | Ruby on Rails 7 + PostgreSQL ([evin-backend](https://github.com/anyellow93/evin-backend)) |

La app no necesita compilación ni bundler: Vue 3 se carga directamente en el navegador, así el despliegue se reduce a servir archivos estáticos.

## Estructura del proyecto

```
evin-frontend/
├── index.html      # punto de entrada
├── css/            # estilos
├── js/             # componentes Vue 3 y lógica de la aplicación
├── img/            # imágenes y recursos
└── robots.txt
```

## Arquitectura

```
┌───────────────────────────┐   HTTP/JSON + JWT   ┌──────────────────┐      ┌────────────┐
│ evin-frontend             │ ──────────────────► │ evin-backend     │ ───► │ PostgreSQL │
│ HTML + CSS + JS (Vue 3)   │ ◄────────────────── │ Rails 7 API      │      └────────────┘
└───────────────────────────┘                     └──────────────────┘
```

---

## Ejecutar en local

No hace falta instalar dependencias. Basta con servir la carpeta con cualquier servidor estático:

```bash
git clone https://github.com/anyellow93/evin-frontend.git
cd evin-frontend

# Opción 1: Python
python3 -m http.server 8080

# Opción 2: extensión "Live Server" de VS Code (clic derecho en index.html → Open with Live Server)
```

Abre `http://localhost:8080`. Para que funcione el login, el backend tiene que estar arrancado (ver [evin-backend](https://github.com/anyellow93/evin-backend)).

---

## Pruebas y análisis estático

Las dependencias de `package.json` son solo de desarrollo: la web sigue sin necesitar compilación. Hace falta Node.js 24 (la versión está en `.nvmrc`).

```bash
npm ci                              # instala las dependencias
npx playwright install chromium     # descarga el navegador de las pruebas (solo la primera vez)
npm test                            # pruebas de extremo a extremo
npm run lint                        # ESLint y comprobación de formato
```

Las pruebas (`tests/e2e/`) usan [Playwright](https://playwright.dev): abren la página en Chromium desde un servidor estático local y la manejan como lo haría una persona. Hay una carpeta por cada capacidad descrita en `openspec/`, un fichero por requisito y una prueba por escenario, con el mismo nombre que el escenario.

Ninguna prueba habla con un servidor real. El fixture de `tests/support/test.js` responde él mismo a las llamadas a la API con las respuestas que declara cada prueba, sirve Vue desde `node_modules` y corta cualquier otra petición. Una prueba falla si la página pide una ruta de la API que no se ha simulado o intenta salir a otro servidor.

La dirección de la API está en `js/config.js` (`apiBaseUrl`). Por defecto es `/api/v1`, relativa, así que la web llama al mismo servidor que la ha servido; un despliegue con la API en otro servidor cambia solo ese fichero.

`npm run serve` sirve la web en `http://127.0.0.1:4173` para verla a mano. Ese servidor no tiene API detrás, así que la página se ve pero sus llamadas fallan: no llega a producción ni a ningún otro servidor.

GitHub Actions (`.github/workflows/ci.yml`) ejecuta `npm run lint` y `npm test` en cada pull request y en cada push a `develop` y `main`. Si una prueba falla, el informe y las trazas de Playwright quedan como artefacto de la ejecución.

## Decisiones técnicas

- **Vue 3 sin bundler**: permite usar componentes reactivos sin la complejidad de un proceso de build, con un despliegue muy sencillo.
- **Frontend y API separados**: cada parte se despliega por separado y la API podría reutilizarse en una app móvil.
- **JWT** para autenticarse contra la API sin depender de cookies de sesión.
- **Accesibilidad desde el diseño**: el público objetivo la necesita, así que se tuvo en cuenta desde el principio.

| Panel del docente | Vista del alumno |
|---|---|
| ![Panel del docente](img/panel-docente.PNG) | ![Vista del alumno](img/captura_alumno.PNG) |

## Prueba la demo

Entra en [evin.click](https://evin.click) con estas cuentas de demostración:

| Rol | Email | Contraseña |
|---|---|---|
| Alumno | demo.alumno@evin.click | Demo1234! |

## Autor

**Ángel López Antón** — Ingeniero Informático
[LinkedIn](https://linkedin.com/in/angellopez26) · [GitHub](https://github.com/anyellow93) · angelopez267@gmail.com
