import { type Page, type Locator } from '@playwright/test';
import { EntidadPage } from './EntidadPage';

export class PostPage extends EntidadPage {
  readonly encabezadoDetalle: Locator;

  constructor(page: Page) {
    super(page, '/post', '/api/posts');
    this.encabezadoDetalle = page.getByTestId('postDetailsHeading');
  }

  /** fecha en formato del campo datetime-local: AAAA-MM-DDTHH:MM */
  async completarFormulario(titulo: string, contenido: string, fecha: string, nombreBlog: string) {
    await this.page.getByTestId('title').fill(titulo);
    await this.page.getByTestId('content').fill(contenido);
    await this.page.getByTestId('date').fill(fecha);
    await this.page.getByTestId('blog').selectOption({ label: nombreBlog });
  }
}
