import { type Page } from '@playwright/test';
import { EntidadPage } from './EntidadPage';

export class TagPage extends EntidadPage {
  constructor(page: Page) {
    super(page, '/tag', '/api/tags');
  }

  async completarFormulario(nombre: string) {
    await this.page.getByTestId('name').fill(nombre);
  }
}
