import { type Page, type Locator, type Response } from '@playwright/test';

/**
 * Page Object base para las pantallas de entidades que genera JHipster (lista, formulario,
 * detalle y diálogo de borrado). Encapsula los localizadores y las acciones;
 * las aserciones quedan en los tests.
 */
export class EntidadPage {
  readonly page: Page;
  readonly ruta: string;
  readonly api: string;
  readonly filas: Locator;
  readonly botonCrear: Locator;
  readonly botonGuardar: Locator;
  readonly cabeceraId: Locator;

  constructor(page: Page, ruta: string, api: string) {
    this.page = page;
    this.ruta = ruta;
    this.api = api;
    // getByTestId usa los atributos data-cy que JHipster pone en sus pantallas (ver playwright.config.ts)
    // En JHipster el atributo data-cy="entityTable" está en cada fila (<tr>) de la lista
    this.filas = page.getByTestId('entityTable');
    this.botonCrear = page.getByTestId('entityCreateButton');
    this.botonGuardar = page.getByTestId('entityCreateSaveButton');
    this.cabeceraId = page.locator('th[jhiSortBy="id"]');
  }

  async abrir(ordenarPorIdDesc = false) {
    const lista = this.esperarLista();
    await this.page.goto(ordenarPorIdDesc ? `${this.ruta}?sort=id,desc` : this.ruta);
    await lista;
  }

  async crear() {
    await this.botonCrear.click();
  }

  /**
   * Guarda el formulario, espera a que la app vuelva a la lista y devuelve
   * el código de estado de la respuesta del POST a la API (201 = creado).
   */
  async guardar(): Promise<number> {
    const creado = this.page.waitForResponse(r => r.url().endsWith(this.api) && r.request().method() === 'POST');
    const lista = this.esperarLista();
    await this.botonGuardar.click();
    const estado = (await creado).status();
    await lista;
    return estado;
  }

  /**
   * En desarrollo JHipster carga 30 registros de ejemplo y la lista muestra 20, del más viejo
   * al más nuevo. Un clic en la cabecera "ID" la ordena de más nuevo a más viejo.
   */
  async ordenarPorIdDescendente() {
    const lista = this.esperarLista();
    await this.cabeceraId.click();
    await lista;
  }

  fila(texto: string): Locator {
    return this.filas.filter({ hasText: texto });
  }

  /** El ID de un registro, leído de la primera columna de su fila en la lista. */
  async idDeFila(texto: string): Promise<number> {
    return Number((await this.fila(texto).locator('td').first().innerText()).trim());
  }

  async abrirDetalle(texto: string) {
    await this.fila(texto).getByTestId('entityDetailsButton').click();
  }

  /** Borra desde la lista confirmando el diálogo; devuelve la respuesta del DELETE. */
  async borrar(texto: string): Promise<Response> {
    await this.fila(texto).getByTestId('entityDeleteButton').click();
    const [respuesta] = await Promise.all([
      this.page.waitForResponse(r => r.url().includes(`${this.api}/`) && r.request().method() === 'DELETE'),
      this.page.getByTestId('entityConfirmDeleteButton').click(),
    ]);
    return respuesta;
  }

  private esperarLista() {
    return this.page.waitForResponse(r => r.url().includes(this.api) && r.request().method() === 'GET');
  }
}
