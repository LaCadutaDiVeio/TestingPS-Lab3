const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const changes = {
    'frontend/src/api/api.ts': [
        ['https://edgistify-assignment.vercel.app/api', 'http://127.0.0.1:3001/api']
    ],
    'frontend/src/pages/Product.tsx': [
        ['sizes: string[];', 'size: string;'],
        ['  const [loading, setLoading]', '  const [query, setQuery] = useState("");\n  const [loading, setLoading]'],
        ['product.sizes[0]', 'product.size.split(",")[0].trim()'],
        ['product.sizes[0]', 'product.size.split(",")[0].trim()'],
        ['product.sizes.map((size)', 'product.size.split(",").map(value => value.trim()).map((size)'],
        ['img1: product.images[0]', 'images: product.images'],
        ['  return (\n    <div className="max-w-7xl', '  const visibleProducts = products.filter(product => product.title.toLowerCase().includes(query.trim().toLowerCase()));\n  return (\n    <div className="max-w-7xl'],
        ['      <div className="grid grid-cols-1', '      <input aria-label="Search products" value={query} onChange={event => setQuery(event.target.value)} className="border rounded p-2 mb-4 w-full" />\n      {visibleProducts.length === 0 && <p>No products found</p>}\n      <div className="grid grid-cols-1'],
        ['{products.map((product)', '{visibleProducts.map((product)'],
        ['key={product._id}', 'key={product._id} data-testid="product-card"']
    ],
    'frontend/src/pages/ProductDetails.tsx': [
        ['images:string', 'images: string[]'],
        ['img1: product.img1', 'images: product.images']
    ],
    'frontend/src/pages/Checkout.tsx': [
        ['img1: string;', 'images: string[];\n  productId: string;'],
        ['img1: item.img1', 'images: item.images'],
        ['productId: item._id', 'productId: item.productId']
    ],
    'frontend/src/components/Navbar.tsx': [
        ['localStorage.removeItem("token");', 'localStorage.removeItem("token");\n    localStorage.removeItem("userId");']
    ],
    'backend/controller/CartController.js': [
        ['const ProductModel = require("../models/ProductModel");', ''],
        ['const { userId, images, title, price, quantity, size, productId } = req.body;', 'const { images, title, price, quantity, size, productId } = req.body;\n    const userId = req.userId;']
    ]
};

const outputs = new Map();
for (const [file, replacements] of Object.entries(changes)) {
    const filename = path.join(root, file);
    let source = fs.readFileSync(filename, 'utf8');
    for (const [before, after] of replacements) {
        if (!source.includes(before)) throw new Error(`Unexpected source in ${file}: ${before}`);
        source = source.replace(before, after);
    }
    outputs.set(filename, source);
}
for (const [file, source] of outputs) fs.writeFileSync(file, source);
const gitignore = path.join(root, '.gitignore');
fs.appendFileSync(gitignore, '\nnode_modules/\n.env\n.env.*\ncoverage/\nplaywright-report/\ntest-results/\naudit-reports/\n*.xml\ndist/\n*.tar.gz\n');
console.log('Application adjustments complete');
