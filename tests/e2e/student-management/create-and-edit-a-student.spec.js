const { test, expect } = require('../../support/test');
const { openStudents, card, names, form } = require('../../support/students');
const data = require('../../fixtures/data');

test.describe('Create and edit a student', () => {
  test.beforeEach(async ({ page, api }) => {
    await openStudents(page, api);
  });

  test('Create', async ({ page, api }) => {
    const newStudent = data.student({ id: 77, nombre: 'Iria Santos', edad: 10, curso: '4º Primaria', dificultad: 'Medio', progreso: 20 });
    api.respond('POST', '/alumnos', { status: 201, body: newStudent });
    const f = form(page);

    await page.getByRole('button', { name: '+ Añadir alumno' }).click();
    await f.name.fill('Iria Santos');
    await f.age.fill('10');
    await f.course.fill('4º Primaria');
    await f.difficulty.selectOption('Medio');
    await f.progress.fill('20');
    await f.save.click();

    await expect(f.root).toBeHidden();
    const [call] = api.received('POST', '/alumnos');
    expect(call.body).toEqual({ nombre: 'Iria Santos', edad: 10, curso: '4º Primaria', dificultad: 'Medio', progreso: 20 });
    await expect(names(page)).toHaveText([...data.students().map((a) => a.nombre), 'Iria Santos']);
  });

  test('Edit', async ({ page, api }) => {
    const [lucia] = data.students();
    const updated = { ...lucia, nombre: 'Lucía Pérez Díaz', curso: '4º Primaria', edad: 10 };
    api.respond('PATCH', '/alumnos/41', { body: updated });
    const f = form(page);

    await card(page, lucia.nombre).getByRole('button', { name: 'Editar' }).click();
    await expect(f.name).toHaveValue(lucia.nombre);
    await f.name.fill('Lucía Pérez Díaz');
    await f.course.fill('4º Primaria');
    await f.age.fill('10');
    await f.save.click();

    await expect(f.root).toBeHidden();
    const [call] = api.received('PATCH', '/alumnos/41');
    expect(call.body).toMatchObject({ nombre: 'Lucía Pérez Díaz', curso: '4º Primaria', edad: 10 });
    await expect(names(page).first()).toHaveText('Lucía Pérez Díaz');
    await expect(card(page, 'Lucía Pérez Díaz')).toContainText('Edad: 10 años');
    await expect(card(page, 'Lucía Pérez Díaz')).toContainText('Curso: 4º Primaria');
  });

  test('Missing name', async ({ page, api }) => {
    const f = form(page);

    await page.getByRole('button', { name: '+ Añadir alumno' }).click();
    await f.name.fill('   ');
    await f.save.click();

    await expect(f.error).toHaveText('El nombre es obligatorio.');
    await expect(f.root).toBeVisible();
    expect(api.received('POST', '/alumnos')).toHaveLength(0);
  });

  test('Error from the API', async ({ page, api }) => {
    api.respond('POST', '/alumnos', { status: 422, body: { errors: ['Edad debe ser mayor que 0'] } });
    const f = form(page);

    await page.getByRole('button', { name: '+ Añadir alumno' }).click();
    await f.name.fill('Iria Santos');
    await f.save.click();

    await expect(f.error).toHaveText('Edad debe ser mayor que 0');
    await expect(f.root).toBeVisible();
    await expect(names(page)).toHaveCount(3);
  });
});
