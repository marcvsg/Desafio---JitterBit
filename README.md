# Desafio JITTER - API de Pedidos

Esse projeto é uma API REST pra gerenciar pedidos. Ela recebe os dados em português, faz a conversão dos campos pro inglês e salva tudo num banco SQLite. Bem direto ao ponto.

## O que foi usado

- Node.js
- Express 5
- better-sqlite3 (banco local, sem precisar instalar nada extra)

## Como rodar

Instala as dependências:

```bash
npm install
```

Sobe o servidor:

```bash
npm start
```

Pronto, a API já tá rodando em `http://localhost:3000`.

Se quiser rodar em modo dev (reinicia sozinho quando salvar um arquivo):

```bash
npm run dev
```

O banco de dados (`orders.db`) é criado sozinho na primeira vez que rodar.

---

## Rotas da API

### Criar um pedido

`POST /order`

Manda o JSON no body com os dados do pedido:

```json
{
  "numeroPedido": "v10089015vdb-01",
  "valorTotal": 10000,
  "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
  "items": [
    {
      "idItem": "2434",
      "quantidadeItem": 1,
      "valorItem": 1000
    }
  ]
}
```

Se deu certo, volta `201`:

```json
{
  "message": "Pedido criado com sucesso",
  "numeroPedido": "v10089015vdb-01"
}
```

Pode dar erro se:
- Faltar algum campo obrigatório (`400`)
- Já existir um pedido com esse número (`409`)

---

### Listar todos os pedidos

`GET /order`

Retorna um array com todos os pedidos salvos. Os dados já vêm no formato transformado (inglês):

```json
[
  {
    "orderId": "v10089015vdb-01",
    "value": 10000,
    "creationDate": "2023-07-19T12:24:11.529Z",
    "items": [
      {
        "productId": "2434",
        "quantity": 1,
        "price": 1000
      }
    ]
  }
]
```

---

### Buscar um pedido pelo número

`GET /order/:orderId`

Exemplo: `GET /order/v10089015vdb-01`

Retorna o pedido com os items dele. Se não existir, volta `404`.

---

### Atualizar um pedido

`PUT /order/:orderId`

Pode mandar só o que quiser atualizar. Não precisa mandar tudo:

```json
{
  "valorTotal": 20000
}
```

Ou atualizar os items também:

```json
{
  "items": [
    {
      "idItem": "9999",
      "quantidadeItem": 5,
      "valorItem": 4000
    }
  ]
}
```

Se o pedido não existir, volta `404`.

---

### Excluir um pedido

`DELETE /order/:orderId`

Remove o pedido e todos os items dele. Se não existir, volta `404`.

---

## Como funciona a transformação dos dados

A API recebe tudo em português, mas salva e retorna em inglês. O mapeamento é esse:

| Chega assim (POST) | Fica assim (banco/GET) |
|---------------------|------------------------|
| numeroPedido | orderId |
| valorTotal | value |
| dataCriacao | creationDate |
| idItem | productId |
| quantidadeItem | quantity |
| valorItem | price |

A data também é normalizada pra ISO 8601 em UTC.

---

## Banco de dados

São duas tabelas:

**Order** — guarda os pedidos

| Coluna | Tipo | O que é |
|--------|------|---------|
| orderId | TEXT (PK) | Número do pedido |
| value | REAL | Valor total |
| creationDate | TEXT | Data de criação |

**Items** — guarda os itens de cada pedido

| Coluna | Tipo | O que é |
|--------|------|---------|
| id | INTEGER (PK) | ID interno |
| orderId | TEXT (FK) | Qual pedido esse item pertence |
| productId | TEXT | ID do produto |
| quantity | INTEGER | Quantidade |
| price | REAL | Preço unitário |

Quando um pedido é excluído, os items dele são apagados junto (cascade).

---

## Organização das pastas

```
Desafio-JITTER/
├── src/
│   ├── database.js        # Cria a conexão e as tabelas
│   ├── routes/
│   │   └── orders.js      # Toda a lógica das rotas e o mapping
│   └── server.js          # Configura o Express e sobe o servidor
├── package.json
├── .gitignore
└── README.md
```

---

## Testando com cURL

Criar pedido:

```bash
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -d '{
    "numeroPedido": "v10089015vdb-01",
    "valorTotal": 10000,
    "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
    "items": [{"idItem": "2434", "quantidadeItem": 1, "valorItem": 1000}]
  }'
```

Buscar pedido:

```bash
curl http://localhost:3000/order/v10089015vdb-01
```

Listar todos:

```bash
curl http://localhost:3000/order
```

Atualizar:

```bash
curl -X PUT http://localhost:3000/order/v10089015vdb-01 \
  -H "Content-Type: application/json" \
  -d '{"valorTotal": 20000}'
```

Excluir:

```bash
curl -X DELETE http://localhost:3000/order/v10089015vdb-01
```
