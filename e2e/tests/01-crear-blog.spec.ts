import { test, expect, type APIRequestContext } from '@playwright/test';
import { BlogPage } from '../pages/BlogPage';
import { crearClienteApi } from '../utils/api';
import { unico } from '../utils/datos';

/**
 * Test E2E 1: con la sesión del login por API, se crea un Blog desde el formulario
 * y se comprueba que aparece en la lista.
 */
test.describe('Crear un Blog', () => {
  let api: APIRequestContext;
  let idCreado: number | undefined;

  test.beforeAll(async () => {
    api = await crearClienteApi();
  });

  test.afterEach(async () => {
    // Limpieza por API, para que el test se pueda repetir
    if (idCreado) await api.delete(`/api/blogs/${idCreado}`);
    idCreado = undefined;
  });

  test.afterAll(async () => {
    await api.dispose();
  });

  test('crea un blog desde el formulario y aparece en la lista', async ({ page }) => {
    const blogs = new BlogPage(page);
    const nombre = `Blog Playwright ${unico()}`;

    await test.step('Abrir la lista de blogs y el formulario', async () => {
      await blogs.abrir();
      await expect(page.getByTestId('BlogHeading')).toBeVisible();
      await blogs.crear();
      await expect(page.getByTestId('BlogCreateUpdateHeading')).toBeVisible();
    });

    await test.step('Completar y guardar', async () => {
      await blogs.completarFormulario(nombre, 'playwright');
      expect(await blogs.guardar()).toBe(201);
    });

    await test.step('El blog aparece en la lista', async () => {
      await expect(page).toHaveURL(/\/blog$/);
      await blogs.ordenarPorIdDescendente();
      await expect(blogs.fila(nombre)).toBeVisible();
      idCreado = await blogs.idDeFila(nombre);
    });
  });
});
