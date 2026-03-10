const express = require('express');
const ordersRouter = require('./routes/orders');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use('/order', ordersRouter);

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
