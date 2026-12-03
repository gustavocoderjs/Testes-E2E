/**
 * Conexão com o SQLite usando o módulo nativo do Node (node:sqlite).
 * Não precisa instalar nenhum driver: requer Node 22.13 ou superior.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PASTA_DATABASE = path.join(__dirname, '..', 'database');

function gerarHashSenha(senha) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, sal, 64).toString('hex');
  return `${sal}:${hash}`;
}

function senhaConfere(senha, armazenado) {
  const [sal, hash] = armazenado.split(':');
  const calculado = crypto.scryptSync(senha, sal, 64);
  return crypto.timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

function abrirBanco(arquivo) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  const db = new DatabaseSync(arquivo);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;');
  db.exec(fs.readFileSync(path.join(PASTA_DATABASE, 'schema.sql'), 'utf8'));
  return db;
}

/** Apaga tudo e recria a massa de dados padrão. */
function popularBanco(db) {
  db.exec(`
    DELETE FROM itens_pedido;
    DELETE FROM pedidos;
    DELETE FROM produtos;
    DELETE FROM usuarios;
    DELETE FROM sqlite_sequence;
  `);
  db.prepare('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)')
    .run('Admin QA', 'admin@minierp.com', gerarHashSenha('Senha@123'));
  db.exec(fs.readFileSync(path.join(PASTA_DATABASE, 'seed.sql'), 'utf8'));
}

function bancoVazio(db) {
  return db.prepare('SELECT COUNT(*) AS total FROM usuarios').get().total === 0;
}

module.exports = { abrirBanco, popularBanco, bancoVazio, senhaConfere };
