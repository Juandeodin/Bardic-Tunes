// Tests de navegador. Cada test arranca su propio servidor (ver tests/ayudas/app.js).
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
    testDir:       'tests/navegador',
    fullyParallel: true,
    workers:       process.env.CI ? 2 : 4,
    forbidOnly:    !!process.env.CI,   // que un test.only olvidado no oculte el resto
    timeout:       30000,
    reporter:      'list',
    use: {
        ...devices['Desktop Chrome'],
        locale:        'es-ES',
        trace:         'retain-on-failure',
        launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] }
    }
});
