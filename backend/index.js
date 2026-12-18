require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

async function start() {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('Missing MONGO_URI or JWT_SECRET');
    await mongoose.connect(process.env.MONGO_URI);
    app.listen(Number(process.env.PORT || 3001), () => console.log('API ready'));
}

start().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
