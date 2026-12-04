import type { Cliente, Movimiento } from './cuentas';

/** Todo lo que guarda el cuaderno. Es también el formato del archivo de respaldo. */
export interface Cuaderno {
  version: 1;
  tienda: string;
  clientes: Cliente[];
  movimientos: Movimiento[];
}

export function cuadernoVacio(): Cuaderno {
  return { version: 1, tienda: '', clientes: [], movimientos: [] };
}

export function aTexto(c: Cuaderno): string {
  return JSON.stringify(c, null, 2);
}

const esTexto = (v: unknown): v is string => typeof v === 'string';
const esFecha = (v: unknown): v is string => esTexto(v) && !Number.isNaN(Date.parse(v));
const esValor = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 1e12;

/**
 * Lee un archivo de respaldo y lo valida por completo antes de usarlo: si algo
 * está dañado, no se carga nada y se dice qué falló. Así un archivo malo
 * nunca borra el cuaderno que ya hay.
 */
export function leerRespaldo(texto: string): { ok: true; cuaderno: Cuaderno } | { ok: false; error: string } {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { ok: false, error: 'El archivo no es un respaldo de Fiado.' };
  }
  const d = datos as Partial<Cuaderno>;
  if (!d || typeof d !== 'object' || d.version !== 1 || !Array.isArray(d.clientes) || !Array.isArray(d.movimientos)) {
    return { ok: false, error: 'El archivo no es un respaldo de Fiado.' };
  }
  const ids = new Set<string>();
  for (const c of d.clientes as unknown[]) {
    const x = c as Partial<Cliente>;
    if (!esTexto(x.id) || !esTexto(x.nombre) || !x.nombre.trim() || !esFecha(x.creado)) return { ok: false, error: 'Hay un cliente dañado en el respaldo.' };
    if (x.telefono !== undefined && !esTexto(x.telefono)) return { ok: false, error: `El teléfono de ${x.nombre} está dañado.` };
    if (x.limite !== undefined && !esValor(x.limite)) return { ok: false, error: `El límite de ${x.nombre} está dañado.` };
    if (ids.has(x.id)) return { ok: false, error: 'Hay clientes repetidos en el respaldo.' };
    ids.add(x.id);
  }
  for (const m of d.movimientos as unknown[]) {
    const x = m as Partial<Movimiento>;
    if (!esTexto(x.id) || !esTexto(x.clienteId) || !ids.has(x.clienteId)) return { ok: false, error: 'Hay una anotación de un cliente que no existe.' };
    if ((x.tipo !== 'fiado' && x.tipo !== 'abono') || !esValor(x.valor) || !esTexto(x.nota) || !esFecha(x.fecha)) {
      return { ok: false, error: 'Hay una anotación dañada en el respaldo.' };
    }
  }
  return {
    ok: true,
    cuaderno: { version: 1, tienda: esTexto(d.tienda) ? d.tienda : '', clientes: d.clientes as Cliente[], movimientos: d.movimientos as Movimiento[] },
  };
}

/** Nombre del archivo de respaldo, con la fecha: fiado-respaldo-2026-12-04.json */
export function nombreRespaldo(ahora: Date = new Date()): string {
  return `fiado-respaldo-${ahora.toISOString().slice(0, 10)}.json`;
}
