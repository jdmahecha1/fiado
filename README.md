# Fiado

El cuaderno de fiados de la tienda de barrio, en el celular. Quién le debe, cuánto y desde cuándo, con un botón para recordarle al cliente por WhatsApp. Funciona sin internet y los datos no salen del teléfono.

**[Abrir Fiado](https://jdmahecha1.github.io/fiado/)**: gratis, sin registro. Se puede instalar como app desde el navegador del celular. Para verlo con datos, toque «Probar con una tienda de ejemplo».

![La lista de quién debe, la cuenta de un cliente y la hoja para anotar un abono](docs/captura.png)

## Qué hace

- **Lista del cuaderno:** el total por cobrar, los que más deben primero, búsqueda y aviso cuando alguien pasa el límite que se le fía.
- **Cuenta de cada cliente:** saldo, historial y botones para anotar un fiado o un abono.
- **Anotar es rápido:** entiende «12.500», «20 mil» o «1,5 millones», tiene «Pagó todo» y los medios de pago de acá (Efectivo, Nequi, Daviplata).
- **Recordatorio por WhatsApp** con el saldo exacto, el nombre de la tienda y un saludo que respeta el trato («Hola, Doña Marta»).
- **Respaldo en archivo:** se descarga y se vuelve a cargar. Un archivo dañado no se carga ni borra nada.
- **Sin internet y sin servidor:** todo se guarda en el dispositivo, así que no hay cuentas, no hay costo y la app nunca se cae.

## Cómo está hecho

- **React + TypeScript + Vite.**
- **IndexedDB** para guardar el cuaderno en el dispositivo.
- **PWA**: se instala y funciona sin conexión gracias a un service worker.
- **La lógica de las cuentas está aparte de la interfaz** (`src/dominio`) y tiene pruebas con Vitest, algunas basadas en propiedades con fast-check que prueban miles de casos al azar.
- **Pruebas de punta a punta con Playwright**, en escritorio y en celular. Una de ellas corta el internet y comprueba que la app sigue funcionando con sus datos.

```bash
npm install
npm run dev        # servidor local
npm test           # pruebas de la lógica
npm run test:e2e   # la app completa en escritorio y celular
```

## Créditos

Diseño y código: toriikarii.

## Licencia

Todos los derechos reservados. Ver [LICENSE](LICENSE).
