import type { Cliente, Movimiento } from './cuentas';
import type { Cuaderno } from './respaldo';

/**
 * Una tienda de ejemplo para probar la app sin escribir nada: clientes con
 * deudas viejas y nuevas, uno que pasó su límite y uno a paz y salvo.
 * Las fechas se cuentan hacia atrás desde `ahora`, para que siempre se vean recientes.
 */
export function cuadernoDeEjemplo(ahora: Date = new Date()): Cuaderno {
  const dia = (d: number, hora = 10) => {
    const f = new Date(ahora);
    f.setDate(f.getDate() - d);
    f.setHours(hora, 15, 0, 0);
    return f.toISOString();
  };
  const c = (id: string, nombre: string, extra: Partial<Cliente> = {}): Cliente => ({ id, nombre, creado: dia(60), ...extra });
  const clientes = [
    c('ej-marta', 'Doña Marta Rodríguez', { telefono: '3001234567', limite: 80000 }),
    c('ej-jairo', 'Don Jairo', { telefono: '3109876543', limite: 50000 }),
    c('ej-yuli', 'Yuli (la del apto 302)', { telefono: '3204567890' }),
    c('ej-andres', 'Andrés el mecánico'),
    c('ej-luz', 'Señora Luz', { telefono: '3157778899', limite: 30000 }),
  ];
  let n = 0;
  const m = (clienteId: string, tipo: 'fiado' | 'abono', valor: number, nota: string, hace: number, hora?: number): Movimiento => ({
    id: `ej-${n++}`,
    clienteId,
    tipo,
    valor,
    nota,
    fecha: dia(hace, hora),
  });
  const movimientos = [
    m('ej-marta', 'fiado', 18500, 'Arroz, aceite y panela', 21),
    m('ej-marta', 'fiado', 9200, 'Huevos y leche', 14),
    m('ej-marta', 'abono', 15000, 'Nequi', 10),
    m('ej-marta', 'fiado', 32000, 'Mercado de la semana', 4, 18),
    m('ej-jairo', 'fiado', 25000, 'Cerveza y gaseosas', 30),
    m('ej-jairo', 'fiado', 18000, 'Cigarrillos y pan', 19),
    m('ej-jairo', 'fiado', 14500, 'Gas y velas', 8),
    m('ej-yuli', 'fiado', 6500, 'Pañales', 3),
    m('ej-yuli', 'fiado', 4800, 'Leche y pan', 1, 7),
    m('ej-andres', 'fiado', 12000, 'Almuerzo', 12),
    m('ej-andres', 'abono', 12000, 'Efectivo', 5),
    m('ej-luz', 'fiado', 21000, 'Remesa', 40),
    m('ej-luz', 'abono', 5000, 'Efectivo', 33),
  ];
  return { version: 1, tienda: 'Tienda La Esquina', clientes, movimientos };
}
