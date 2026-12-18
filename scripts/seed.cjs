const mongoose = require('../backend/node_modules/mongoose');
const Product = require('../backend/models/ProductModel');

const image = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="240" height="160"%3E%3Crect width="240" height="160" fill="%23d4d4d4"/%3E%3C/svg%3E';
const products = [
    { title: 'Oxford Shirt', price: 40 },
    { title: 'Denim Jacket', price: 70 },
    { title: 'Cotton Trousers', price: 55 }
];

async function seed() {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27019/clothify_e2e';
    await mongoose.connect(uri);
    try {
        if (mongoose.connection.name !== 'clothify_e2e') throw new Error('Seed requires clothify_e2e');
        for (const item of products) {
            await Product.updateOne({ title: item.title }, { $set: { ...item, category: 'Clothes', description: 'Sample product', brand: 'Demo', rating: 4, images: [image], quantity: 100, size: 'S,M,L' } }, { upsert: true });
        }
    } finally {
        await mongoose.disconnect();
    }
}
seed().catch(error => { console.error(error); process.exitCode = 1; });
