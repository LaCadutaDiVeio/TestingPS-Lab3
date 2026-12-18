const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests/e2e',
    workers: 1,
    forbidOnly: Boolean(process.env.CI),
    reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/e2e.xml' }]],
    use: {
        baseURL: 'http://127.0.0.1:4173',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure'
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: [
        {
            command: 'node scripts/seed.cjs && npm --prefix backend start',
            url: 'http://127.0.0.1:3001/',
            env: { PORT: '3001', MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27019/clothify_e2e', JWT_SECRET: 'local-lab-test-key' },
            timeout: 60000
        },
        {
            command: 'npm --prefix frontend run dev -- --host 127.0.0.1 --port 4173 --strictPort',
            url: 'http://127.0.0.1:4173/',
            timeout: 60000
        }
    ]
});
