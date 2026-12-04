import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  diasDesde,
  enlaceWhatsApp,
  haceCuanto,
  leerValor,
  mensajeCobro,
  pesos,
  resumen,
  saldo,
  telefonoWhatsApp,
  totalPorCobrar,
  type Cliente,
  type Movimiento,
} from '../src/dominio/cuentas';

const cliente = (id: string, nombre: string, extra: Partial<Cliente> = {}): Cliente => ({ id, nombre, creado: '2026-12-01T10:00:00Z', ...extra });
let n = 0;
const mov = (clienteId: string, tipo: 'fiado' | 'abono', valor: number, fecha = '2026-12-01T12:00:00Z'): Movimiento => ({
  id: String(n++),
  clienteId,
  tipo,
  valor,
  nota: '',
  fecha,
});

describe('saldo', () => {
  it('suma lo fiado y resta lo abonado', () => {
    const movs = [mov('a', 'fiado', 12000), mov('a', 'fiado', 3500), mov('a', 'abono', 10000), mov('b', 'fiado', 99999)];
    expect(saldo(movs, 'a')).toBe(5500);
  });

  it('puede quedar a favor del cliente', () => {
    expect(saldo([mov('a', 'fiado', 5000), mov('a', 'abono', 8000)], 'a')).toBe(-3000);
  });

  it('no depende del orden de los movimientos', () => {
    const arb = fc.array(fc.record({ tipo: fc.constantFrom('fiado' as const, 'abono' as const), valor: fc.integer({ min: 1, max: 5_000_000 }) }), { maxLength: 40 });
    fc.assert(
      fc.property(arb, (lista) => {
        const movs = lista.map((x) => mov('a', x.tipo, x.valor));
        const esperado = lista.reduce((t, x) => t + (x.tipo === 'fiado' ? x.valor : -x.valor), 0);
        expect(saldo(movs, 'a')).toBe(esperado);
        expect(saldo([...movs].reverse(), 'a')).toBe(esperado);
      }),
    );
  });
});

describe('resumen', () => {
  const clientes = [cliente('a', 'Doña Marta'), cliente('b', 'Don Jairo', { limite: 50000 }), cliente('c', 'Andrés')];
  const movs = [
    mov('a', 'fiado', 20000, '2026-11-20T10:00:00Z'),
    mov('b', 'fiado', 60000, '2026-11-25T10:00:00Z'),
    mov('b', 'abono', 5000, '2026-11-28T10:00:00Z'),
    mov('c', 'fiado', 4000),
    mov('c', 'abono', 4000),
  ];
  const filas = resumen(clientes, movs);

  it('pone primero a los que más deben y al final a los que están a paz y salvo', () => {
    expect(filas.map((f) => f.cliente.id)).toEqual(['b', 'a', 'c']);
    expect(filas.map((f) => f.saldo)).toEqual([55000, 20000, 0]);
  });

  it('marca a quien pasó su límite', () => {
    expect(filas[0]!.pasado).toBe(true);
    expect(filas[1]!.pasado).toBe(false);
  });

  it('recuerda el último abono', () => {
    expect(filas[0]!.ultimoAbono).toBe('2026-11-28T10:00:00Z');
    expect(filas[1]!.ultimoAbono).toBeUndefined();
  });

  it('el total por cobrar ignora los saldos a favor del cliente', () => {
    const conFavor = resumen([cliente('x', 'X'), cliente('y', 'Y')], [mov('x', 'fiado', 7000), mov('y', 'abono', 3000)]);
    expect(totalPorCobrar(conFavor)).toBe(7000);
  });
});

describe('pesos', () => {
  it('pone puntos de miles y el signo', () => {
    expect(pesos(45000)).toBe('$45.000');
    expect(pesos(1250000)).toBe('$1.250.000');
    expect(pesos(800)).toBe('$800');
    expect(pesos(-3000)).toBe('-$3.000');
    expect(pesos(0)).toBe('$0');
  });
});

describe('leerValor', () => {
  it('entiende los valores como los escribe la gente', () => {
    expect(leerValor('45000')).toBe(45000);
    expect(leerValor('45.000')).toBe(45000);
    expect(leerValor('$45.000')).toBe(45000);
    expect(leerValor('$ 1.250.000')).toBe(1250000);
    expect(leerValor('45 mil')).toBe(45000);
    expect(leerValor('2k')).toBe(2000);
    expect(leerValor('1,5 millones')).toBe(1500000);
    expect(leerValor('1.5 millones')).toBe(1500000);
  });

  it('rechaza lo que no es un valor', () => {
    for (const malo of ['', '   ', 'abc', '0', '-500', '12a', 'mil']) expect(leerValor(malo), malo).toBeNull();
  });

  it('lee de vuelta lo que escribe pesos()', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 999_999_999 }), (v) => {
        expect(leerValor(pesos(v))).toBe(v);
      }),
    );
  });
});

describe('WhatsApp', () => {
  it('arma el número colombiano en el formato que pide WhatsApp', () => {
    expect(telefonoWhatsApp('300 123 4567')).toBe('573001234567');
    expect(telefonoWhatsApp('+57 300-123-4567')).toBe('573001234567');
    expect(telefonoWhatsApp('573001234567')).toBe('573001234567');
    expect(telefonoWhatsApp('6012345678')).toBeNull();
    expect(telefonoWhatsApp('300123')).toBeNull();
  });

  it('el mensaje usa el primer nombre, el saldo y la tienda', () => {
    const m = mensajeCobro(cliente('a', 'Marta Lucía Gómez'), 45000, 'Tienda Don Pacho');
    expect(m).toContain('Hola, Marta.');
    expect(m).toContain('$45.000');
    expect(m).toContain('en Tienda Don Pacho');
    expect(m).not.toMatch(/[—–]/);
  });

  it('respeta el trato: Don, Doña, Señora van con el nombre', () => {
    expect(mensajeCobro(cliente('a', 'Don Pacho'), 1000, '')).toContain('Hola, Don Pacho.');
    expect(mensajeCobro(cliente('a', 'Doña Marta Rodríguez'), 1000, '')).toContain('Hola, Doña Marta.');
    expect(mensajeCobro(cliente('a', 'señora Luz'), 1000, '')).toContain('Hola, señora Luz.');
    expect(mensajeCobro(cliente('a', 'Yuli (la del apto 302)'), 1000, '')).toContain('Hola, Yuli.');
  });

  it('el enlace lleva el número y el texto codificado', () => {
    const e = enlaceWhatsApp('3001234567', 'Hola, ¿cómo va?');
    expect(e).toBe(`https://wa.me/573001234567?text=${encodeURIComponent('Hola, ¿cómo va?')}`);
    expect(enlaceWhatsApp('123', 'x')).toBeNull();
  });
});

describe('fechas', () => {
  const ahora = new Date('2026-12-04T15:00:00Z');
  it('cuenta los días y los dice en palabras', () => {
    expect(diasDesde('2026-12-04T08:00:00Z', ahora)).toBe(0);
    expect(haceCuanto('2026-12-04T08:00:00Z', ahora)).toBe('hoy');
    expect(haceCuanto('2026-12-03T10:00:00Z', ahora)).toBe('ayer');
    expect(haceCuanto('2026-11-29T10:00:00Z', ahora)).toBe('hace 5 días');
    expect(haceCuanto('2026-11-10T10:00:00Z', ahora)).toBe('hace 3 semanas');
    expect(haceCuanto('2026-09-01T10:00:00Z', ahora)).toBe('hace 3 meses');
  });
});
