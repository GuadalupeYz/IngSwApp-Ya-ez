import { test, expect, type APIRequestContext } from '@playwright/test';
import { TagPage } from '../pages/TagPage';
import { crearClienteApi } from '../utils/api';
import { unico } from '../utils/datos';

/**
 * Test E2E 3: se crea un Tag desde el formulario y después se lo borra desde la lista,
 * confirmando el diálogo. Se verifica en la pantalla y por API que ya no existe.
 */
test.describe('Crear y borrar un Tag', () => {
  let api: APIRequestContext;
  let idTag: number | undefined;

  test.beforeAll(async () => {
    api = await crearClienteApi();
  });

  test.afterEach(async () => {
    // Si el test falló antes de borrar, se limpia por API
    if (idTag) await api.delete(`/api/tags/${idTag}`);
    idTag = undefined;
  });

  test.afterAll(async () => {
    await api.dispose();
  });

  test('crea un tag, lo ve en la lista y lo borra', async ({ page }) => {
    const tags = new TagPage(page);
    const nombre = `tag-${unico()}`;
    let idCreado = 0;

    await test.step('Crear el tag desde el formulario', async () => {
      await tags.abrir();
      await tags.crear();
      await tags.completarFormulario(nombre);
      expect(await tags.guardar()).toBe(201);
    });

    await test.step('El tag aparece en la lista', async () => {
      await tags.ordenarPorIdDescendente();
      await expect(tags.fila(nombre)).toBeVisible();
      idCreado = await tags.idDeFila(nombre);
      idTag = idCreado;
    });

    await test.step('Borrarlo confirmando el diálogo: la API responde 204', async () => {
      const respuesta = await tags.borrar(nombre);
      expect(respuesta.status()).toBe(204);
      idTag = undefined;
    });

    await test.step('Ya no está: ni en la lista recargada ni en la API', async () => {
      await tags.abrir(true);
      await expect(tags.fila(nombre)).toHaveCount(0);
      const consulta = await api.get(`/api/tags/${idCreado}`);
      expect(consulta.status()).toBe(404);
    });
  });
});
