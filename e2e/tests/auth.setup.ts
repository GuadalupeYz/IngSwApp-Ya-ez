import { test as setup, expect } from '@playwright/test';
import { SESION_ADMIN } from '../playwright.config';
import { obtenerToken } from '../utils/api';
import { CLAVE_TOKEN } from '../utils/datos';

/**
 * Login por API (no por la pantalla): se pide el token a /api/authenticate y se guarda
 * en el localStorage del navegador, que es donde lo busca el frontend de JHipster.
 * Esa sesión se guarda en un archivo y todos los tests arrancan con ella.
 */
setup('login por API', async ({ page, request }) => {
  const token = await obtenerToken(request);
  expect(token).toBeTruthy();

  await page.goto('/');
  await page.evaluate(([clave, valor]) => localStorage.setItem(clave, JSON.stringify(valor)), [CLAVE_TOKEN, token]);

  await page.context().storageState({ path: SESION_ADMIN });
});
