const { test, expect } = require('../../support/test');
const { abrirAlumnos, tarjeta, nombres, formulario } = require('../../support/alumnos');
const datos = require('../../fixtures/datos');

test.describe('Create and edit a student', () => {
  test.beforeEach(async ({ page, api }) => {
    await abrirAlumnos(page, api);
  });

  test('Create', async ({ page, api }) => {
    const nuevo = datos.alumno({ id: 77, nombre: 'Iria Santos', edad: 10, curso: '4º Primaria', dificultad: 'Medio', progreso: 20 });
    api.responder('POST', '/alumnos', { status: 201, body: nuevo });
    const f = formulario(page);

    await page.getByRole('button', { name: '+ Añadir alumno' }).click();
    await f.nombre.fill('Iria Santos');
    await f.edad.fill('10');
    await f.curso.fill('4º Primaria');
    await f.dificultad.selectOption('Medio');
    await f.progreso.fill('20');
    await f.guardar.click();

    await expect(f.raiz).toBeHidden();
    const [llamada] = api.recibidas('POST', '/alumnos');
    expect(llamada.cuerpo).toEqual({ nombre: 'Iria Santos', edad: 10, curso: '4º Primaria', dificultad: 'Medio', progreso: 20 });
    await expect(nombres(page)).toHaveText([...datos.alumnos().map((a) => a.nombre), 'Iria Santos']);
  });

  test('Edit', async ({ page, api }) => {
    const [lucia] = datos.alumnos();
    const actualizada = { ...lucia, nombre: 'Lucía Pérez Díaz', curso: '4º Primaria', edad: 10 };
    api.responder('PATCH', '/alumnos/41', { body: actualizada });
    const f = formulario(page);

    await tarjeta(page, lucia.nombre).getByRole('button', { name: 'Editar' }).click();
    await expect(f.nombre).toHaveValue(lucia.nombre);
    await f.nombre.fill('Lucía Pérez Díaz');
    await f.curso.fill('4º Primaria');
    await f.edad.fill('10');
    await f.guardar.click();

    await expect(f.raiz).toBeHidden();
    const [llamada] = api.recibidas('PATCH', '/alumnos/41');
    expect(llamada.cuerpo).toMatchObject({ nombre: 'Lucía Pérez Díaz', curso: '4º Primaria', edad: 10 });
    await expect(nombres(page).first()).toHaveText('Lucía Pérez Díaz');
    await expect(tarjeta(page, 'Lucía Pérez Díaz')).toContainText('Edad: 10 años');
    await expect(tarjeta(page, 'Lucía Pérez Díaz')).toContainText('Curso: 4º Primaria');
  });

  test('Missing name', async ({ page, api }) => {
    const f = formulario(page);

    await page.getByRole('button', { name: '+ Añadir alumno' }).click();
    await f.nombre.fill('   ');
    await f.guardar.click();

    await expect(f.error).toHaveText('El nombre es obligatorio.');
    await expect(f.raiz).toBeVisible();
    expect(api.recibidas('POST', '/alumnos')).toHaveLength(0);
  });

  test('Error from the API', async ({ page, api }) => {
    api.responder('POST', '/alumnos', { status: 422, body: { errors: ['Edad debe ser mayor que 0'] } });
    const f = formulario(page);

    await page.getByRole('button', { name: '+ Añadir alumno' }).click();
    await f.nombre.fill('Iria Santos');
    await f.guardar.click();

    await expect(f.error).toHaveText('Edad debe ser mayor que 0');
    await expect(f.raiz).toBeVisible();
    await expect(nombres(page)).toHaveCount(3);
  });
});
