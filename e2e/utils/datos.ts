// Datos de prueba separados de los tests (buena práctica vista en clase).
export const usuarioAdmin = {
  username: process.env.E2E_USUARIO ?? 'admin',
  password: process.env.E2E_CLAVE ?? 'admin',
};

// Clave con la que el frontend de JHipster guarda el token JWT
export const CLAVE_TOKEN = 'jhi-authenticationToken';

// Sufijo único por corrida: los tests se pueden repetir sin chocar con datos anteriores
export const unico = () => `${Date.now()}`;
