const { defineConfig } = require('cypress');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ARQUIVO_BANCO_TESTE = path.join(__dirname, 'data', 'app-test.db');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/e2e/**/*.cy.js',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: true,
    retries: { runMode: 1, openMode: 0 },

    setupNodeEvents(on) {
      on('task', {
        /**
         * Executa uma consulta SQL (somente leitura) no banco de teste.
         * Permite validar a camada de dados depois de uma ação na UI ou na API.
         * Uso: cy.task('consultarBanco', { sql: 'SELECT ...', parametros: [1] })
         */
        consultarBanco({ sql, parametros = [] }) {
          if (!/^\s*select/i.test(sql)) {
            throw new Error('consultarBanco aceita apenas consultas SELECT');
          }
          const db = new DatabaseSync(ARQUIVO_BANCO_TESTE);
          try {
            return db.prepare(sql).all(...parametros).map((linha) => ({ ...linha }));
          } finally {
            db.close();
          }
        },
      });
    },
  },
});
