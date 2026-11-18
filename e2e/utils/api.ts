import { request, type APIRequestContext } from '@playwright/test';
import { BASE_URL } from '../playwright.config';
import { usuarioAdmin } from './datos';

/** Login por API: POST /api/authenticate devuelve el token JWT. */
export async function obtenerToken(api: APIRequestContext): Promise<string> {
  const respuesta = await api.post('/api/authenticate', { data: { ...usuarioAdmin, rememberMe: true } });
  if (!respuesta.ok()) {
    throw new Error(`El login por API falló con estado ${respuesta.status()}`);
  }
  const { id_token } = await respuesta.json();
  return id_token;
}

/**
 * Cliente HTTP ya autenticado (Authorization: Bearer <token>).
 * Los tests lo usan para preparar y limpiar datos por API, sin pasar por la pantalla.
 */
export async function crearClienteApi(): Promise<APIRequestContext> {
  const anonimo = await request.newContext({ baseURL: BASE_URL });
  const token = await obtenerToken(anonimo);
  await anonimo.dispose();
  return request.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
}
