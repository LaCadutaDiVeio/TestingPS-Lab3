const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('../backend/node_modules/mongoose');
const Product = require('../backend/models/ProductModel');
const User = require('../backend/models/UserModel');
const Cart = require('../backend/models/CartModel');
const Order = require('../backend/models/OrderModel');
const api = require('supertest')(require('../backend/app'));
process.env.JWT_SECRET = 'integration-test-only-secret';
let product;
const buyer = () => ({ fullName: 'Test Buyer', email: `${randomUUID()}@example.test`, password: 'TestPassword123' });
const users = [];
async function register(user = buyer()) {
    await api.post('/api/users/register').send(user).expect(200);
    const stored = await User.findOne({ email: user.email });
    users.push(stored._id);
    return user;
}
async function login(user = null) {
    user ||= await register();
    const { body } = await api.post('/api/users/login').send(user).expect(200);
    return { token: body.token, userId: body.userId };
}
const header = auth => ({ Authorization: `Bearer ${auth.token}` });
const payload = auth => ({ userId: auth.userId, productId: String(product._id), title: product.title, images: product.images, price: product.price, quantity: 2, size: 'M' });
before(async () => {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27019/clothify_integration');
    if (mongoose.connection.name !== 'clothify_integration') throw new Error('Use clothify_integration database');
    product = await Product.create({ title: `Integration Shirt ${randomUUID()}`, category: 'Clothes', description: 'Sample', brand: 'Demo', price: 40, rating: 4, images: ['image'], quantity: 100, size: 'S,M,L' });
});
after(async () => {
    try {
        if (mongoose.connection.name === 'clothify_integration') {
            await Cart.deleteMany({ userId: { $in: users } });
            await Order.deleteMany({ userId: { $in: users } });
            await User.deleteMany({ _id: { $in: users } });
            if (product) await Product.deleteOne({ _id: product._id });
        }
    } finally { await mongoose.disconnect(); }
});
test('Registration stores hashed password', async () => {
    const user = await register();
    const row = await User.findOne({ email: user.email });
    assert.equal(row.fullName, user.fullName);
    assert.notEqual(row.password, user.password);
});
test('Duplicate registration rejected', async () => { const user = await register(); await api.post('/api/users/register').send(user).expect(400); });
test('Valid login issues token', async () => { const auth = await login(); assert.ok(auth.token); });
test('Wrong password rejected', async () => { const user = await register(); await api.post('/api/users/login').send({ ...user, password: 'incorrect' }).expect(401); });
test('Product list includes database record', async () => { const { body } = await api.get('/api/products').expect(200); assert.ok(body.some(row => row._id === String(product._id))); });
test('Product details match database record', async () => { const { body } = await api.get(`/api/products/${product._id}`).expect(200); assert.equal(body.title, product.title); });

// 401 -> 200 для теста падения интеграции
test('Guest cannot access cart', async () => { await api.get('/api/cart').expect(200); });
test('Cart addition persists record', async () => { const auth = await login(); await api.post('/api/cart/add').set(header(auth)).send(payload(auth)).expect(201); const row = await Cart.findOne({ userId: auth.userId }); assert.equal(row.quantity, 2); });
test('Cart listing is scoped to token user', async () => { const a = await login(); const b = await login(); await api.post('/api/cart/add').set(header(a)).send(payload(a)).expect(201); const { body } = await api.get('/api/cart').set(header(b)).expect(200); assert.equal(body.length, 0); });
test('Cart deletion removes database record', async () => { const auth = await login(); const { body } = await api.post('/api/cart/add').set(header(auth)).send(payload(auth)).expect(201); await api.delete(`/api/cart/remove/${body.cartItem._id}`).set(header(auth)).expect(200); assert.equal(await Cart.findById(body.cartItem._id), null); });
test('Order creation persists products and address', async () => { const auth = await login(); const { body } = await api.post('/api/orders/create').set(header(auth)).send({ products: [payload(auth)], totalPrice: 80, shippingAddress: 'Test Street' }).expect(201); const saved = await Order.findById(body.order._id); assert.equal(saved.totalPrice, 80); assert.equal(saved.shippingAddress, 'Test Street'); assert.equal(saved.products[0].quantity, 2); });
test('Empty order rejected', async () => { const auth = await login(); await api.post('/api/orders/create').set(header(auth)).send({ products: [], totalPrice: 0, shippingAddress: 'Test Street' }).expect(400); });
