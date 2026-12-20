const { test } = require('node:test');
const assert = require('node:assert/strict');
const Product = require('../backend/models/ProductModel');
const Cart = require('../backend/models/CartModel');
const Order = require('../backend/models/OrderModel');
const User = require('../backend/models/UserModel');
const product = require('../backend/controller/ProductController');
const cart = require('../backend/controller/CartController');
const order = require('../backend/controller/OrderController');
const user = require('../backend/controller/UserController');
const { protect } = require('../backend/middleware/authentication');
const bcrypt = require('../backend/node_modules/bcryptjs');
const jwt = require('../backend/node_modules/jsonwebtoken');
const mongoose = require('../backend/node_modules/mongoose');

const id = new mongoose.Types.ObjectId().toString();
const item = { title: 'Oxford Shirt', productId: id, userId: id, images: ['image'], price: 40, quantity: 2, size: 'M' };
const error = new Error('test error');
const reject = async () => { throw error; };
const response = () => {
    let done;
    const completed = new Promise(resolve => { done = resolve; });
    const res = { code: 200, body: undefined, completed, status(code) { this.code = code; return this; }, json(body) { this.body = body; done(); return this; }, send(body) { return this.json(body); } };
    return res;
};
async function invoke(fn, req = {}) {
    const res = response();
    await fn({ body: {}, params: {}, userId: id, ...req }, res);
    await res.completed;
    return res;
}
function cases(name, model, method, handler, rows) {
    for (const [label, result, code, request, check] of rows) {
        test(`${name}: ${label}`, async t => {
            t.mock.method(model, method, result === error ? reject : async () => result);
            const res = await invoke(handler, request);
            assert.equal(res.code, code);
            if (check) check(res.body);
        });
    }
}

// повреждён ради проверки падения на unit-тесте (код статуса 201 вместо 200)
cases('Product list', Product, 'find', product.getProducts, [
    ['returns products', [item], 201, {}, body => assert.deepEqual(body, [item])]
]);
test('Product list: forwards database error', async t => {
    t.mock.method(Product, 'find', reject);
    let forwarded;
    await product.getProducts({}, response(), value => { forwarded = value; });
    assert.equal(forwarded, error);
});
cases('Product details', Product, 'findById', product.getSingleProducts, [
    ['found', item, 200, { params: { id } }, body => assert.equal(body.title, item.title)],
    ['missing', null, 404, { params: { id } }],
    ['database error', error, 500, { params: { id } }]
]);
cases('Cart list', Cart, 'find', cart.getCart, [
    ['returns user items', [item], 200, {}, body => assert.equal(body.length, 1)],
    ['database error', error, 500]
]);
test('Cart add: saves item under token user', async t => {
    let saved;
    t.mock.method(Cart.prototype, 'save', async function () { saved = this; });
    const res = await invoke(cart.addCart, { body: { ...item, userId: new mongoose.Types.ObjectId().toString() } });
    assert.equal(res.code, 201);
    assert.equal(String(saved.userId), id);
    assert.equal(saved.quantity, 2);
});
test('Cart add: database error', async t => {
    t.mock.method(Cart.prototype, 'save', reject);
    assert.equal((await invoke(cart.addCart, { body: item })).code, 500);
});
cases('Cart update', Cart, 'findByIdAndUpdate', cart.updateCart, [
    ['found', item, 200, { body: { quantity: 2 }, params: { id } }, body => assert.equal(body.cartItem.quantity, 2)],
    ['missing', null, 404, { params: { id } }],
    ['database error', error, 500, { params: { id } }]
]);
cases('Cart remove', Cart, 'findByIdAndDelete', cart.removeCart, [
    ['found', item, 200, { params: { id } }],
    ['missing', null, 404, { params: { id } }],
    ['database error', error, 500, { params: { id } }]
]);
const orderBody = { products: [item], totalPrice: 80, shippingAddress: 'Test Street' };
test('Order create: persists order', async t => {
    let saved;
    t.mock.method(Order.prototype, 'save', async function () { saved = this; });
    assert.equal((await invoke(order.createOrder, { body: orderBody })).code, 201);
    assert.equal(saved.totalPrice, 80);
    assert.equal(saved.paymentStatus, 'Pending');
});
for (const [label, body] of [['empty', { ...orderBody, products: [] }], ['missing', {}]]) {
    test(`Order create: ${label} products`, async () => assert.equal((await invoke(order.createOrder, { body })).code, 400));
}
test('Order create: database error', async t => {
    t.mock.method(Order.prototype, 'save', reject);
    assert.equal((await invoke(order.createOrder, { body: orderBody })).code, 500);
});
cases('Order list', Order, 'find', order.getOrders, [
    ['returns orders', [orderBody], 200, {}, body => assert.equal(body[0].totalPrice, 80)],
    ['database error', error, 500]
]);
process.env.JWT_SECRET = 'unit-test-only-secret';
test('Auth: absent token', async () => assert.equal((await invoke(protect, { headers: {} })).code, 401));
test('Auth: invalid token', async () => assert.equal((await invoke(protect, { headers: { authorization: 'Bearer invalid' } })).code, 401));
test('Auth: valid token', async () => {
    const req = { headers: { authorization: `Bearer ${jwt.sign({ userId: id }, process.env.JWT_SECRET)}` } };
    let next = false;
    await protect(req, response(), () => { next = true; });
    assert.equal(next, true);
    assert.equal(req.userId, id);
});
const credentials = { fullName: 'Buyer', email: 'buyer@example.test', password: 'TestPassword123' };
test('Register: duplicate email', async t => {
    t.mock.method(User, 'findOne', async () => credentials);
    assert.equal((await invoke(user.register, { body: credentials })).code, 400);
});
test('Register: hashes password and saves account', async t => {
    let saved;
    t.mock.method(User, 'findOne', async () => null);
    t.mock.method(User.prototype, 'save', async function () { saved = this; });
    assert.equal((await invoke(user.register, { body: credentials })).code, 200);
    assert.notEqual(saved.password, credentials.password);
    assert.equal(await bcrypt.compare(credentials.password, saved.password), true);
});
test('Login: absent account', async t => {
    t.mock.method(User, 'findOne', async () => null);
    assert.equal((await invoke(user.login, { body: credentials })).code, 404);
});
for (const [label, result, code] of [['wrong password', false, 401], ['correct password', true, 200], ['hash error', error, 500]]) {
    test(`Login: ${label}`, async t => {
        t.mock.method(User, 'findOne', async () => ({ _id: id, password: 'hash', name: 'Buyer' }));
        t.mock.method(bcrypt, 'compare', (password, hash, callback) => callback(result === error ? error : null, result === true));
        const res = await invoke(user.login, { body: credentials });
        assert.equal(res.code, code);
        if (code === 200) assert.equal(jwt.verify(res.body.token, process.env.JWT_SECRET).userId, id);
    });
}
