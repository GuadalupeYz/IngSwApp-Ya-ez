import { test, expect, type APIRequestContext } from '@playwright/test';
import { PostPage } from '../pages/PostPage';
import { crearClienteApi } from '../utils/api';
import { unico } from '../utils/datos';

/**
 * Test E2E 2: se crea un Blog por API y después, desde el formulario, un Post asignado
 * a ese blog. Se abre el detalle del post y se verifica su contenido.
 */
test.describe('Crear un Post', () => {
  let api: APIRequestContext;
  let blog: { id: number; name: string };
  let idPost: number | undefined;

  test.beforeAll(async () => {
    api = await crearClienteApi();
  });

  test.beforeEach(async () => {
    // Preparación por API: el blog al que se va a asignar el post
    const respuesta = await api.post('/api/blogs', { data: { name: `Blog de posts ${unico()}`, handle: 'posts' } });
    expect(respuesta.status()).toBe(201);
    blog = await respuesta.json();
  });

  test.afterEach(async () => {
    if (idPost) await api.delete(`/api/posts/${idPost}`);
    idPost = undefined;
    await api.delete(`/api/blogs/${blog.id}`);
  });

  test.afterAll(async () => {
    await api.dispose();
  });

  test('crea un post asignado a un blog y muestra su detalle', async ({ page }) => {
    const posts = new PostPage(page);
    const titulo = `Post Playwright ${unico()}`;
    const contenido = 'Contenido escrito por un test de Playwright';

    await test.step('Completar el formulario de un post nuevo', async () => {
      await posts.abrir();
      await posts.crear();
      await expect(page.getByTestId('PostCreateUpdateHeading')).toBeVisible();
      await posts.completarFormulario(titulo, contenido, '2026-11-13T10:00', blog.name);
    });

    await test.step('Guardar: la API responde 201', async () => {
      expect(await posts.guardar()).toBe(201);
    });

    await test.step('Abrir el detalle del post desde la lista', async () => {
      await posts.ordenarPorIdDescendente();
      idPost = await posts.idDeFila(titulo);
      await posts.abrirDetalle(titulo);
      await expect(posts.encabezadoDetalle).toBeVisible();
    });

    await test.step('El detalle muestra título, contenido y blog', async () => {
      await expect(page.getByText(titulo)).toBeVisible();
      await expect(page.getByText(contenido)).toBeVisible();
      await expect(page.getByText(blog.name)).toBeVisible();
    });
  });
});
