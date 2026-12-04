import { openDB } from 'idb';
import { aTexto, cuadernoVacio, leerRespaldo, type Cuaderno } from '../dominio/respaldo';

/**
 * El cuaderno vive en el navegador (IndexedDB): funciona sin internet y sin
 * servidor. Se guarda entero en un solo registro; para una tienda son pocos datos.
 */
const db = openDB('fiado', 1, {
  upgrade(d) {
    d.createObjectStore('datos');
  },
});

export async function cargar(): Promise<Cuaderno> {
  const guardado: unknown = await (await db).get('datos', 'cuaderno');
  if (!guardado) return cuadernoVacio();
  // Se valida igual que un respaldo, por si algo quedó a medias.
  const r = leerRespaldo(JSON.stringify(guardado));
  return r.ok ? r.cuaderno : cuadernoVacio();
}

export async function guardar(c: Cuaderno): Promise<void> {
  await (await db).put('datos', JSON.parse(aTexto(c)) as Cuaderno, 'cuaderno');
}

/** Le pide al navegador que no borre los datos cuando le falte espacio. */
export async function pedirGuardadoPersistente(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // Algunos navegadores no lo permiten; los datos igual se guardan.
  }
}
