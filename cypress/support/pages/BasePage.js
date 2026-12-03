/**
 * Page Object base: comportamento comum a todas as páginas.
 * As páginas concretas herdam desta classe (orientação a objetos: herança).
 */
export default class BasePage {
  constructor(caminho) {
    this.caminho = caminho;
  }

  visitar() {
    cy.visit(this.caminho);
    return this;
  }

  /** Seleciona elementos pelo atributo data-cy (seletor estável, imune a CSS). */
  elemento(dataCy) {
    return cy.get(`[data-cy="${dataCy}"]`);
  }

  preencher(dataCy, valor) {
    this.elemento(dataCy).clear();
    if (valor !== undefined && valor !== null && valor !== '') {
      this.elemento(dataCy).type(String(valor));
    }
    return this;
  }
}
