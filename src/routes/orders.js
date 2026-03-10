const { Router } = require('express');
const db = require('../database');

const router = Router();

// Prepared statements
const insertOrder = db.prepare(
  'INSERT INTO "Order" (orderId, value, creationDate) VALUES (?, ?, ?)'
);
const insertItem = db.prepare(
  'INSERT INTO Items (orderId, productId, quantity, price) VALUES (?, ?, ?, ?)'
);
const selectOrder = db.prepare('SELECT * FROM "Order" WHERE orderId = ?');
const selectItems = db.prepare('SELECT productId, quantity, price FROM Items WHERE orderId = ?');
const selectAllOrders = db.prepare('SELECT * FROM "Order"');
const deleteOrder = db.prepare('DELETE FROM "Order" WHERE orderId = ?');
const updateOrder = db.prepare(
  'UPDATE "Order" SET value = ?, creationDate = ? WHERE orderId = ?'
);
const deleteItems = db.prepare('DELETE FROM Items WHERE orderId = ?');

// Mapping: body (PT) -> banco (EN)
function mapOrderToDB(body) {
  return {
    orderId: body.numeroPedido,
    value: body.valorTotal,
    creationDate: new Date(body.dataCriacao).toISOString(),
    items: body.items.map((item) => ({
      productId: item.idItem,
      quantity: item.quantidadeItem,
      price: item.valorItem,
    })),
  };
}

// POST /order - Criar pedido
router.post('/', (req, res) => {
  const { numeroPedido, valorTotal, dataCriacao, items } = req.body;

  if (!numeroPedido || valorTotal == null || !dataCriacao || !items) {
    return res.status(400).json({ error: 'Campos obrigatorios: numeroPedido, valorTotal, dataCriacao, items' });
  }

  const existing = selectOrder.get(numeroPedido);
  if (existing) {
    return res.status(409).json({ error: 'Pedido ja existe' });
  }

  const mapped = mapOrderToDB(req.body);

  const createOrder = db.transaction((order) => {
    insertOrder.run(order.orderId, order.value, order.creationDate);
    for (const item of order.items) {
      insertItem.run(order.orderId, item.productId, item.quantity, item.price);
    }
  });

  try {
    createOrder(mapped);
    res.status(201).json({ message: 'Pedido criado com sucesso', numeroPedido });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /order - Listar todos os pedidos
router.get('/', (_req, res) => {
  const orders = selectAllOrders.all();
  const result = orders.map((order) => ({
    ...order,
    items: selectItems.all(order.orderId),
  }));
  res.json(result);
});

// GET /order/:orderId - Obter pedido por numero
router.get('/:orderId', (req, res) => {
  const order = selectOrder.get(req.params.orderId);
  if (!order) {
    return res.status(404).json({ error: 'Pedido nao encontrado' });
  }
  order.items = selectItems.all(order.orderId);
  res.json(order);
});

// PUT /order/:orderId - Atualizar pedido
router.put('/:orderId', (req, res) => {
  const { orderId } = req.params;
  const { valorTotal, dataCriacao, items } = req.body;

  const existing = selectOrder.get(orderId);
  if (!existing) {
    return res.status(404).json({ error: 'Pedido nao encontrado' });
  }

  const update = db.transaction(() => {
    updateOrder.run(
      valorTotal ?? existing.value,
      dataCriacao ? new Date(dataCriacao).toISOString() : existing.creationDate,
      orderId
    );
    if (items) {
      deleteItems.run(orderId);
      for (const item of items) {
        insertItem.run(orderId, item.idItem, item.quantidadeItem, item.valorItem);
      }
    }
  });

  try {
    update();
    res.json({ message: 'Pedido atualizado com sucesso', orderId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /order/:orderId - Excluir pedido
router.delete('/:orderId', (req, res) => {
  const { orderId } = req.params;

  const existing = selectOrder.get(orderId);
  if (!existing) {
    return res.status(404).json({ error: 'Pedido nao encontrado' });
  }

  deleteOrder.run(orderId);
  res.json({ message: 'Pedido excluido com sucesso', orderId });
});

module.exports = router;
