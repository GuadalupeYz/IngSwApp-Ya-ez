import { type Page } from '@playwright/test';
import { EntidadPage } from './EntidadPage';

export class BlogPage extends EntidadPage {
  constructor(page: Page) {
    super(page, '/blog', '/api/blogs');
  }

  async completarFormulario(nombre: string, handle: string) {
    await this.page.getByTestId('name').fill(nombre);
    await this.page.getByTestId('handle').fill(handle);
  }
}
