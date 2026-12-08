// Helpers for the students section.
const { expect } = require('@playwright/test');
const { openWithSession, menu } = require('./page');

/** Opens the students section with the session of a professional already stored. */
async function openStudents(page, api, role = 'profesor') {
  const session = await openWithSession(page, api, role);
  await menu(page, 'alumnos').click();
  await expect(page.locator('#alumnos')).toBeVisible();
  await expect(page.locator('#app-alumnos .skeleton-card-alumno')).toHaveCount(0);
  return session;
}

const cards = (page) => page.locator('#app-alumnos .card-alumno');
const card = (page, name) => cards(page).filter({ hasText: name });
const names = (page) => page.locator('#app-alumnos .card-alumno h3');

/** Fields of the create and edit form, which have no associated label. */
function form(page) {
  const root = page.locator('#app-alumnos .modal-overlay');
  return {
    root,
    name: root.locator('input[type="text"]').nth(0),
    course: root.locator('input[type="text"]').nth(1),
    age: root.locator('input[type="number"]').nth(0),
    progress: root.locator('input[type="number"]').nth(1),
    difficulty: root.locator('select'),
    error: root.locator('.form-error'),
    save: root.locator('button[type="submit"]'),
  };
}

/** Answers the browser dialogs (confirm and alert) and records them. */
function handleDialogs(page, accept = true) {
  const dialogs = [];
  page.on('dialog', async (dialog) => {
    dialogs.push({ type: dialog.type(), message: dialog.message() });
    if (accept) await dialog.accept();
    else await dialog.dismiss();
  });
  return dialogs;
}

module.exports = { openStudents, cards, card, names, form, handleDialogs };
