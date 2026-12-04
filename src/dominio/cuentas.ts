/**
 * Las cuentas del cuaderno de fiados. Lógica pura: no sabe nada de React ni
 * de dónde se guardan los datos, y todo lo que hace tiene pruebas.
 *
 * Los valores son pesos enteros (el peso colombiano no usa centavos en la tienda).
 */

export interface Cliente {
  id: string;
  nombre: string;
  /** Celular para el recordatorio por WhatsApp. Opcional. */
  telefono?: string;
  /** Hasta cuánto se le fía. Opcional: sin límite si no se pone. */
  limite?: number;
  creado: string;
}

export type TipoMovimiento = 'fiado' | 'abono';

export interface Movimiento {
  id: string;
  clienteId: string;
  tipo: TipoMovimiento;
  valor: number;
  /** Qué se llevó o cómo pagó: "arroz y aceite", "Nequi". */
  nota: string;
  /** Fecha y hora ISO. */
  fecha: string;
}

export interface Resumen {
  cliente: Cliente;
  saldo: number;
  /** Último movimiento de cualquier tipo. */
  ultimo?: string;
  /** Último abono, para saber hace cuánto no paga. */
  ultimoAbono?: string;
  /** Si el saldo pasa el límite que se le puso. */
  pasado: boolean;
}

/** Lo que debe un cliente: lo fiado menos lo abonado. Puede quedar a favor (negativo). */
export function saldo(movs: readonly Movimiento[], clienteId: string): number {
  let s = 0;
  for (const m of movs) if (m.clienteId === clienteId) s += m.tipo === 'fiado' ? m.valor : -m.valor;
  return s;
}

/** Resumen de cada cliente, los que más deben primero; a paz y salvo al final, por nombre. */
export function resumen(clientes: readonly Cliente[], movs: readonly Movimiento[]): Resumen[] {
  const filas = clientes.map((c) => {
    const propios = movs.filter((m) => m.clienteId === c.id);
    const fechas = propios.map((m) => m.fecha).sort();
    const abonos = propios.filter((m) => m.tipo === 'abono').map((m) => m.fecha).sort();
    const s = saldo(propios, c.id);
    return { cliente: c, saldo: s, ultimo: fechas.at(-1), ultimoAbono: abonos.at(-1), pasado: c.limite !== undefined && s > c.limite };
  });
  return filas.sort((a, b) => b.saldo - a.saldo || a.cliente.nombre.localeCompare(b.cliente.nombre, 'es'));
}

/** Total por cobrar en la tienda (solo saldos a favor de la tienda). */
export function totalPorCobrar(filas: readonly Resumen[]): number {
  return filas.reduce((t, f) => t + Math.max(0, f.saldo), 0);
}

/** "$45.000" a partir de 45000. Los negativos llevan el signo adelante. */
export function pesos(n: number): string {
  const abs = Math.abs(Math.round(n));
  const conPuntos = String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}$${conPuntos}`;
}

/**
 * Lee un valor como lo escribe la gente: "45000", "45.000", "$45.000",
 * "45 mil", "1,5 millones", "2k". Devuelve null si no se entiende o es 0.
 */
export function leerValor(texto: string): number | null {
  const t = texto.toLowerCase().replace(/\$/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const m = /^(\d+(?:[.,]\d+)*)\s*(mil|k|millon|millones|m)?$/.exec(t);
  if (!m) return null;
  let numero = m[1]!;
  const unidad = m[2];
  let valor: number;
  if (unidad) {
    // Con unidad, la coma o el punto son decimales: "1,5 millones".
    valor = Number(numero.replace(',', '.'));
    valor *= unidad === 'mil' || unidad === 'k' ? 1_000 : 1_000_000;
  } else {
    // Sin unidad, puntos y comas son separadores de miles: "45.000".
    numero = numero.replace(/[.,]/g, '');
    valor = Number(numero);
  }
  if (!Number.isFinite(valor) || valor <= 0) return null;
  return Math.round(valor);
}

/**
 * Un celular colombiano en el formato que pide WhatsApp: 57 + 10 dígitos.
 * Acepta "300 123 4567", "+57 300-123-4567", "573001234567". Null si no es válido.
 */
export function telefonoWhatsApp(texto: string): string | null {
  const d = texto.replace(/\D/g, '');
  const local = d.length === 12 && d.startsWith('57') ? d.slice(2) : d;
  return /^3\d{9}$/.test(local) ? `57${local}` : null;
}

/** El primer nombre, salvo que empiece con Don, Doña, Señor o Señora: ahí van las dos palabras. */
export function primerNombre(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/);
  const trato = /^(don|doña|dona|señor|señora|senor|senora|sr\.?|sra\.?|seño|profe)$/i.test(palabras[0] ?? '');
  return palabras.slice(0, trato ? 2 : 1).join(' ') || nombre;
}

/** El recordatorio de cobro: amable, con el saldo exacto y el nombre de la tienda. */
export function mensajeCobro(cliente: Cliente, deuda: number, tienda: string): string {
  const nombre = primerNombre(cliente.nombre);
  const deTienda = tienda.trim() ? ` en ${tienda.trim()}` : '';
  return `Hola, ${nombre}. Le escribo de la tienda${deTienda} para recordarle que tiene pendiente ${pesos(deuda)}. Cuando pueda pasar, con mucho gusto. ¡Gracias!`;
}

/** Enlace que abre WhatsApp con el mensaje listo para enviar. Null si el número no sirve. */
export function enlaceWhatsApp(telefono: string, texto: string): string | null {
  const t = telefonoWhatsApp(telefono);
  return t ? `https://wa.me/${t}?text=${encodeURIComponent(texto)}` : null;
}

/** Días completos entre dos fechas ISO (o entre una fecha y ahora). */
export function diasDesde(fecha: string, ahora: Date = new Date()): number {
  return Math.max(0, Math.floor((ahora.getTime() - new Date(fecha).getTime()) / 86_400_000));
}

/** "hoy", "ayer", "hace 5 días", "hace 3 semanas", "hace 2 meses". */
export function haceCuanto(fecha: string, ahora: Date = new Date()): string {
  const d = diasDesde(fecha, ahora);
  if (d === 0) return 'hoy';
  if (d === 1) return 'ayer';
  if (d < 14) return `hace ${d} días`;
  if (d < 60) return `hace ${Math.floor(d / 7)} semanas`;
  return `hace ${Math.floor(d / 30)} meses`;
}

/** Un id corto y único para clientes y movimientos. */
export function nuevoId(): string {
  return crypto.randomUUID();
}
