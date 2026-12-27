const { test, expect } = require('../ayudas/app');
const { CONTRASENA } = require('../ayudas/servidor');

test('registrarse entra en la app y muestra el tutorial solo la primera vez', async ({ page, servidor }) => {
    await page.goto('/');
    await page.click('#show-register');
    await page.fill('#reg-username', 'Elminster');
    await page.fill('#reg-password', CONTRASENA);
    await page.fill('#reg-password2', 'otra-cosa');
    await page.click('#btn-register');
    await expect(page.locator('#login-error')).toHaveText('Las contraseñas no coinciden.');

    await page.fill('#reg-password2', CONTRASENA);
    await page.click('#btn-register');
    await expect(page.locator('#current-username')).toHaveText('Elminster');
    await expect(page.locator('.tutorial-popover')).toBeVisible();

    const guardado = page.waitForResponse(r => r.request().method() === 'PUT' && r.ok());
    await page.click('.tutorial-skip');
    await guardado;
    const recargado = page.waitForResponse('**/api/campaigns');
    await page.reload();
    expect((await (await recargado).json()).tutorialSeen).toBe(true);
    await expect(page.locator('#current-username')).toBeVisible();
    await page.waitForTimeout(1000);   // el tutorial sale a los 700 ms
    await expect(page.locator('body')).not.toHaveClass(/tutorial-active/);
});

test('iniciar sesión, con error si la contraseña es incorrecta', async ({ page, usuario }) => {
    await page.goto('/');
    await page.fill('#login-username', usuario.nombre);
    await page.fill('#login-password', 'incorrecta');
    await page.click('#btn-login');
    await expect(page.locator('#login-error')).toHaveText('Usuario o contraseña incorrectos');
    await expect(page.locator('.app-wrapper')).toBeHidden();

    await page.fill('#login-password', CONTRASENA);
    await page.press('#login-password', 'Enter');
    await expect(page.locator('.app-wrapper')).toBeVisible();
});

test('cerrar sesión vuelve al inicio y no se recupera al recargar', async ({ page, abrirApp }) => {
    await abrirApp();
    page.on('dialog', d => d.accept());
    await page.click('#btn-logout');
    await expect(page.locator('#login-screen')).toBeVisible();
    await page.reload();
    await expect(page.locator('#login-screen')).toBeVisible();
});

test('una sesión caducada pide entrar de nuevo', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('bardic-token', 'caducado'));
    await page.reload();
    await expect(page.locator('#login-screen')).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('bardic-token'))).toBeNull();
});

test('el enlace para invitar a un café se abre en otra pestaña', async ({ page, abrirApp }) => {
    await abrirApp();
    const enlace = page.locator('.app-header #link-coffee');
    await expect(enlace).toBeInViewport({ ratio: 1 });
    await expect(enlace).toHaveAttribute('href', 'https://buymeacoffee.com/juancas999u');
    await expect(enlace).toHaveAttribute('target', '_blank');
});
