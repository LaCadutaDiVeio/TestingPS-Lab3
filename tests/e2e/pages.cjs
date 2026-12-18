class AuthPage {
    constructor(page) {
        this.page = page;
        this.logout = page.getByRole('button', { name: 'Logout' });
    }
    async register(buyer) {
        await this.page.goto('/signup');
        await this.page.getByPlaceholder('Name').fill(buyer.fullName);
        await this.page.getByPlaceholder('Email').fill(buyer.email);
        await this.page.getByPlaceholder('Password').fill(buyer.password);
        await this.page.getByRole('button', { name: 'Sign Up', exact: true }).click();
    }
    async login(buyer) {
        await this.page.goto('/login');
        await this.page.locator('input[type=email]').fill(buyer.email);
        await this.page.locator('input[type=password]').fill(buyer.password);
        await this.page.getByRole('button', { name: 'Login', exact: true }).click();
    }
}

class CatalogPage {
    constructor(page) {
        this.page = page;
        this.search = page.getByRole('textbox', { name: 'Search products' });
    }
    async open() { await this.page.goto('/products'); }
    product(title) { return this.page.getByTestId('product-card').filter({ has: this.page.getByRole('heading', { name: title, exact: true }) }); }
    async add(title, size) {
        const card = this.product(title);
        await card.getByRole('combobox').selectOption(size);
        await card.getByRole('button', { name: 'Add Cart' }).click();
    }
}

class CartPage {
    constructor(page) { this.page = page; }
    async open() { await this.page.goto('/cart'); }
    async checkout() { await this.page.getByRole('button', { name: 'Proceed to Checkout' }).click(); }
}

class CheckoutPage {
    constructor(page) { this.page = page; }
    async submit(data) {
        for (const [name, value] of Object.entries(data)) await this.page.locator(`input[name="${name}"]`).fill(value);
        await this.page.getByRole('button', { name: 'Place Order' }).click();
    }
}

module.exports = { AuthPage, CatalogPage, CartPage, CheckoutPage };
