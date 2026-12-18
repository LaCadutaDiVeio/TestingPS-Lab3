const express = require('express');
const cors = require('cors');
const { userRouter } = require('./routes/UserRoutes');
const { productRouter } = require('./routes/ProductRoutes');
const { cartRouter } = require('./routes/CartRoutes');
const { orderRouter } = require('./routes/OrderRoutes');

const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (req, res) => res.json({ status: 'ok' }));
app.use('/api/users', userRouter);
app.use('/api/products', productRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', orderRouter);
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    res.status(500).json({ message: 'Internal server error' });
});
module.exports = app;
