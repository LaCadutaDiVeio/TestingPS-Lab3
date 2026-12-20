const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');
const { AuthPage, CatalogPage, CartPage, CheckoutPage } = require('./pages.cjs');

const api = 'http://127.0.0.1:3001/api';
const buyer = () => ({ fullName: 'Test Buyer', email: `${randomUUID()}@example.test`, password: 'TestPassword123' });

async function registered(request) {
    const user = buyer();
    const response = await request.post(`${api}/users/register`, { data: user });
    expect(response.ok()).toBeTruthy();
    return user;
}

async function login(page, user) {
    const auth = new AuthPage(page);
    await auth.login(user);
    await expect(auth.logout).toBeVisible();
    return auth;
}

async function seedCart(request, user) {
    const response = await request.post(`${api}/users/login`, { data: user });
    expect(response.ok()).toBeTruthy();
    const { token, userId } = await response.json();
    const list = await request.get(`${api}/products`);
    expect(list.ok()).toBeTruthy();
    const product = (await list.json()).find(item => item.title === 'Oxford Shirt');
    expect(product).toBeTruthy();
    const added = await request.post(`${api}/cart/add`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { userId, productId: product._id, title: product.title, images: product.images, price: product.price, quantity: 2, size: 'M' }
    });
    expect(added.status()).toBe(201);
}

test('UI-01 registration', async ({ page }) => {
    const auth = new AuthPage(page);
    const response = page.waitForResponse(r => r.url().endsWith('/api/users/register') && r.request().method() === 'POST');
    await auth.register(buyer());
    expect((await response).status()).toBe(200);
    await expect(page).toHaveURL(/\/login$/);
});

test('UI-02 login', async ({ page, request }) => {
    await login(page, await registered(request));
    await new CartPage(page).open();
    await expect(page.getByRole('heading', { name: 'Your Cart' })).toBeVisible();
});

test('UI-03 search', async ({ page }) => {
    const catalog = new CatalogPage(page);
    await catalog.open();
    await expect(catalog.product('Denim Jacket')).toBeVisible();
    await catalog.search.fill('  oXfOrD  ');
    await expect(catalog.product('Oxford Shirt')).toBeVisible();
    await expect(catalog.product('Denim Jacket')).toHaveCount(0);
    await catalog.search.fill('not-found-123');
    await expect(page.getByText('No products found')).toBeVisible();
    await catalog.search.clear();
    await expect(catalog.product('Denim Jacket')).toBeVisible();
});

test('UI-04 add to cart', async ({ page, request }) => {
    await login(page, await registered(request));
    const catalog = new CatalogPage(page);
    await catalog.open();
    const response = page.waitForResponse(r => r.url().endsWith('/api/cart/add') && r.request().method() === 'POST');
    await catalog.add('Oxford Shirt', 'M');
    expect((await response).status()).toBe(201);
    await new CartPage(page).open();
    await expect(page.getByRole('heading', { name: 'Oxford Shirt' })).toBeVisible();
    await expect(page.getByText('Qty: 1', { exact: true })).toBeVisible();
    await expect(page.getByText(/Total:/)).toContainText('40');
});

test('UI-05 checkout', async ({ page, request }, testInfo) => {
    const user = await registered(request);
    await seedCart(request, user);

    await login(page, user);

    const cart = new CartPage(page);
    await cart.open();
    await cart.checkout();

    await new CheckoutPage(page).submit({
        firstName: 'Test',
        lastName: 'Buyer',
        email: user.email,
        address: '10 Test Street',
        city: 'Test City',
        pinCode: '123456'
    });

    await expect(page).toHaveURL(/\/placed$/);
    await expect(page.getByText('Order Summary')).toBeVisible();

    await expect(
        page.getByText('Shipping Address:', { exact: true }).locator('..')
    ).toContainText('10 Test Street');

    await expect(
        page.getByText('Total Price:', { exact: true }).locator('..')
    ).toContainText('80');

    await expect(
        page.getByText('Oxford Shirt', { exact: true })
    ).toBeVisible();

    // 2 -> 999 
    await expect(
        page.getByText('Quantity: 999')
    ).toBeVisible();

    await expect(
        page.getByText('Order ID:', { exact: true }).locator('..')
    ).toContainText(/[a-f0-9]{24}/i);

    await page.screenshot({
        path: testInfo.outputPath('order-confirmation.png'),
        fullPage: true
    });
});

test('UI-06 logout', async ({ page, request }) => {
    const auth = await login(page, await registered(request));
    await auth.logout.click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(auth.logout).toHaveCount(0);
    await new CartPage(page).open();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('userId'))).toBeNull();
});
