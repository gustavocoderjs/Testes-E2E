-- Modelo de dados do Mini ERP (SQLite)

CREATE TABLE IF NOT EXISTS usuarios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,
  senha_hash  TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS produtos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT    NOT NULL,
  sku         TEXT    NOT NULL UNIQUE,
  preco       REAL    NOT NULL CHECK (preco > 0),
  estoque     INTEGER NOT NULL CHECK (estoque >= 0),
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pedidos (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  subtotal             REAL    NOT NULL,
  percentual_desconto  INTEGER NOT NULL,
  desconto             REAL    NOT NULL,
  total                REAL    NOT NULL,
  criado_em            TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS itens_pedido (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id       INTEGER NOT NULL REFERENCES pedidos(id),
  produto_id      INTEGER NOT NULL REFERENCES produtos(id),
  quantidade      INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario  REAL    NOT NULL
);
