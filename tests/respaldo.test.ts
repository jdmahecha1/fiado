import { describe, expect, it } from 'vitest';
import { resumen } from '../src/dominio/cuentas';
import { cuadernoDeEjemplo } from '../src/dominio/ejemplo';
import { aTexto, cuadernoVacio, leerRespaldo, nombreRespaldo } from '../src/dominio/respaldo';

describe('respaldo', () => {
  it('lo que se exporta se vuelve a leer igual', () => {
    const c = cuadernoDeEjemplo(new Date('2026-12-04T12:00:00Z'));
    const r = leerRespaldo(aTexto(c));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.cuaderno).toEqual(c);
  });

  it('un cuaderno vacío también es un respaldo válido', () => {
    expect(leerRespaldo(aTexto(cuadernoVacio())).ok).toBe(true);
  });

  it('rechaza archivos que no son de Fiado', () => {
    for (const t of ['', 'hola', '[]', '{}', '{"version":2,"clientes":[],"movimientos":[]}']) {
      const r = leerRespaldo(t);
      expect(r.ok, t).toBe(false);
    }
  });

  it('rechaza un respaldo con algo dañado y dice qué', () => {
    const base = cuadernoDeEjemplo(new Date('2026-12-04T12:00:00Z'));
    const casos: [(c: ReturnType<typeof cuadernoDeEjemplo>) => void, RegExp][] = [
      [(c) => (c.movimientos[0]!.valor = -5), /anotación dañada/],
      [(c) => (c.movimientos[0]!.clienteId = 'nadie'), /no existe/],
      [(c) => (c.clientes[0]!.nombre = '   '), /cliente dañado/],
      [(c) => c.clientes.push({ ...c.clientes[0]! }), /repetidos/],
      [(c) => (c.clientes[1]!.limite = 1.5), /límite/],
    ];
    for (const [dañar, mensaje] of casos) {
      const c = structuredClone(base);
      dañar(c);
      const r = leerRespaldo(aTexto(c));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(mensaje);
    }
  });

  it('el archivo lleva la fecha en el nombre', () => {
    expect(nombreRespaldo(new Date('2026-12-04T12:00:00Z'))).toBe('fiado-respaldo-2026-12-04.json');
  });
});

describe('tienda de ejemplo', () => {
  const filas = resumen(cuadernoDeEjemplo().clientes, cuadernoDeEjemplo().movimientos);
  it('tiene de todo: alguien pasado del límite y alguien a paz y salvo', () => {
    expect(filas.some((f) => f.pasado)).toBe(true);
    expect(filas.some((f) => f.saldo === 0)).toBe(true);
    expect(filas[0]!.saldo).toBeGreaterThan(filas.at(-1)!.saldo);
  });
});
