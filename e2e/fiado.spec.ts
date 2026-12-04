import { expect, test } from '@playwright/test';

test('con la tienda de ejemplo se ve quién debe y se puede anotar un abono', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'El cuaderno está en blanco' })).toBeVisible();
  await page.screenshot({ path: `test-results/vacio-${info.project.name}.png` });
  await page.getByRole('button', { name: 'Probar con una tienda de ejemplo' }).click();

  await expect(page.getByText('Por cobrar')).toBeVisible();
  // Don Jairo es el que más debe y pasó su límite.
  const primero = page.locator('.clientes li').first();
  await expect(primero).toContainText('Don Jairo');
  await expect(primero).toContainText('Pasó el límite');
  await page.screenshot({ path: `test-results/lista-${info.project.name}.png` });

  await primero.getByRole('button').click();
  await expect(page.locator('.saldo strong')).toHaveText('$57.500');
  const wa = page.getByRole('link', { name: 'Recordarle por WhatsApp' });
  await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/573109876543\?text=.*57\.500/);
  await page.screenshot({ path: `test-results/ficha-${info.project.name}.png` });

  await page.getByRole('button', { name: 'Anotar abono' }).click();
  await page.getByLabel('¿Cuánto?').fill('20 mil');
  await expect(page.locator('#vista-valor')).toHaveText('$20.000');
  await page.getByRole('button', { name: 'Nequi' }).click();
  await page.screenshot({ path: `test-results/anotar-${info.project.name}.png` });
  await page.getByRole('button', { name: 'Anotar abono' }).last().click();
  await expect(page.locator('.saldo strong')).toHaveText('$37.500');
  const fila = page.locator('.historial li').first();
  await expect(fila).toContainText('Nequi');
  await expect(fila.locator('.hist-valor')).toHaveText('−$20.000');
  // La fila del abono no hereda el estilo del botón verde (pasó en la 0.1.0).
  await expect(fila).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  // El botón de atrás vuelve a la lista.
  await page.goBack();
  await expect(page.getByText('Por cobrar')).toBeVisible();
});

test('un cliente nuevo con su fiado sigue ahí después de recargar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Agregar el primer cliente' }).click();
  await page.getByLabel('Nombre o como le dicen').fill('Don Pacho');
  await page.getByLabel('Celular (opcional, para WhatsApp)').fill('300 12');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('10 números')).toBeVisible();
  await page.getByLabel('Celular (opcional, para WhatsApp)').fill('300 123 4567');
  await page.getByRole('button', { name: 'Guardar' }).click();

  await page.getByRole('button', { name: 'Anotar fiado' }).click();
  await page.getByLabel('¿Cuánto?').fill('abc');
  await page.getByRole('button', { name: 'Anotar fiado' }).last().click();
  await expect(page.getByText('Escriba un valor')).toBeVisible();
  await page.getByLabel('¿Cuánto?').fill('12.500');
  await page.getByRole('button', { name: 'Anotar fiado' }).last().click();
  await expect(page.locator('.saldo strong')).toHaveText('$12.500');

  // Al recargar sigue en la misma cuenta, con lo anotado; y al volver, en la lista.
  await page.reload();
  await expect(page.locator('.saldo strong')).toHaveText('$12.500');
  await expect(page.getByRole('link', { name: 'Recordarle por WhatsApp' })).toHaveAttribute('href', /Hola%2C%20Don%20Pacho\./);
  await page.getByRole('button', { name: 'Volver al cuaderno' }).click();
  await expect(page.locator('.clientes')).toContainText('Don Pacho');
  await expect(page.locator('.total strong')).toHaveText('$12.500');
});

test('un respaldo dañado no se carga ni borra nada', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Probar con una tienda de ejemplo' }).click();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'malo.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1,"clientes":[{"id":1}],"movimientos":[]}') });
  await expect(page.getByRole('status')).toContainText('dañado');
  await page.getByRole('button', { name: 'Volver al cuaderno' }).click();
  await expect(page.locator('.clientes li')).toHaveCount(5);
});

test('instalada, funciona sin internet y conserva los datos', async ({ page, context }) => {
  const app = 'http://localhost:5179/';
  await page.goto(app);
  await page.getByRole('button', { name: 'Probar con una tienda de ejemplo' }).click();
  await expect(page.locator('.clientes li')).toHaveCount(5);
  // Esperar a que el service worker tome el control de la página.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.clientes li')).toHaveCount(5);
  await expect(page.locator('.total strong')).not.toHaveText('$0');
  await context.setOffline(false);
});
