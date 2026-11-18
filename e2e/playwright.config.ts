import { defineConfig, devices } from '@playwright/test';

// URL de la app JHipster (desarrollo con ./mvnw o deploy en Docker). Se puede cambiar con BASE_URL.
export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8080';
// Archivo donde el paso de setup guarda la sesión (el token JWT en el localStorage)
export const SESION_ADMIN = '.auth/admin.json';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  retries: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    locale: 'es-AR',
    // Las pantallas de JHipster traen atributos data-cy pensados para tests: getByTestId los usa
    testIdAttribute: 'data-cy',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    // 1) Setup: login por API y se guarda la sesión
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    // 2) Los tests arrancan con esa sesión: ya están logueados, sin pasar por la pantalla de login
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: SESION_ADMIN },
      dependencies: ['setup'],
    },
  ],
});
