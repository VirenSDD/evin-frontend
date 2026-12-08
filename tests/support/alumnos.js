// Ayudas de la sección Alumnos.
const { expect } = require('@playwright/test');
const { abrirConSesion, menu } = require('./pagina');

/** Abre la sección Alumnos con la sesión de un profesional ya guardada. */
async function abrirAlumnos(page, api, rol = 'profesor') {
  const sesion = await abrirConSesion(page, api, rol);
  await menu(page, 'alumnos').click();
  await expect(page.locator('#alumnos')).toBeVisible();
  await expect(page.locator('#app-alumnos .skeleton-card-alumno')).toHaveCount(0);
  return sesion;
}

const tarjetas = (page) => page.locator('#app-alumnos .card-alumno');
const tarjeta = (page, nombre) => tarjetas(page).filter({ hasText: nombre });
const nombres = (page) => page.locator('#app-alumnos .card-alumno h3');

/** Campos del formulario de alta y edición, que no tienen etiqueta asociada. */
function formulario(page) {
  const raiz = page.locator('#app-alumnos .modal-overlay');
  return {
    raiz,
    nombre: raiz.locator('input[type="text"]').nth(0),
    curso: raiz.locator('input[type="text"]').nth(1),
    edad: raiz.locator('input[type="number"]').nth(0),
    progreso: raiz.locator('input[type="number"]').nth(1),
    dificultad: raiz.locator('select'),
    error: raiz.locator('.form-error'),
    guardar: raiz.locator('button[type="submit"]'),
  };
}

/** Responde a los avisos del navegador (confirm y alert) y los anota. */
function atenderAvisos(page, aceptar = true) {
  const avisos = [];
  page.on('dialog', async (aviso) => {
    avisos.push({ tipo: aviso.type(), mensaje: aviso.message() });
    if (aceptar) await aviso.accept();
    else await aviso.dismiss();
  });
  return avisos;
}

module.exports = { abrirAlumnos, tarjetas, tarjeta, nombres, formulario, atenderAvisos };
