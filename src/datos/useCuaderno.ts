import { useCallback, useEffect, useRef, useState } from 'react';
import { nuevoId, type Cliente, type Movimiento, type TipoMovimiento } from '../dominio/cuentas';
import type { Cuaderno } from '../dominio/respaldo';
import { cargar, guardar, pedirGuardadoPersistente } from './almacen';

/** El cuaderno en memoria y las acciones que lo cambian. Cada cambio se guarda solo. */
export function useCuaderno() {
  const [cuaderno, setCuaderno] = useState<Cuaderno | null>(null);
  const actual = useRef<Cuaderno | null>(null);

  useEffect(() => {
    void cargar().then((c) => {
      actual.current = c;
      setCuaderno(c);
    });
    void pedirGuardadoPersistente();
  }, []);

  const cambiar = useCallback((f: (c: Cuaderno) => Cuaderno) => {
    if (!actual.current) return;
    const nuevo = f(actual.current);
    actual.current = nuevo;
    setCuaderno(nuevo);
    void guardar(nuevo);
  }, []);

  const agregarCliente = useCallback(
    (datos: Omit<Cliente, 'id' | 'creado'>): string => {
      const id = nuevoId();
      cambiar((c) => ({ ...c, clientes: [...c.clientes, { ...datos, id, creado: new Date().toISOString() }] }));
      return id;
    },
    [cambiar],
  );

  const editarCliente = useCallback(
    (id: string, datos: Omit<Cliente, 'id' | 'creado'>) =>
      cambiar((c) => ({ ...c, clientes: c.clientes.map((x) => (x.id === id ? { ...datos, id, creado: x.creado } : x)) })),
    [cambiar],
  );

  const borrarCliente = useCallback(
    (id: string) =>
      cambiar((c) => ({ ...c, clientes: c.clientes.filter((x) => x.id !== id), movimientos: c.movimientos.filter((m) => m.clienteId !== id) })),
    [cambiar],
  );

  const anotar = useCallback(
    (clienteId: string, tipo: TipoMovimiento, valor: number, nota: string) => {
      const m: Movimiento = { id: nuevoId(), clienteId, tipo, valor, nota: nota.trim(), fecha: new Date().toISOString() };
      cambiar((c) => ({ ...c, movimientos: [...c.movimientos, m] }));
    },
    [cambiar],
  );

  const borrarMovimiento = useCallback((id: string) => cambiar((c) => ({ ...c, movimientos: c.movimientos.filter((m) => m.id !== id) })), [cambiar]);

  const ponerTienda = useCallback((tienda: string) => cambiar((c) => ({ ...c, tienda: tienda.trim() })), [cambiar]);

  const reemplazar = useCallback((nuevo: Cuaderno) => cambiar(() => nuevo), [cambiar]);

  return { cuaderno, agregarCliente, editarCliente, borrarCliente, anotar, borrarMovimiento, ponerTienda, reemplazar };
}

export type Acciones = Omit<ReturnType<typeof useCuaderno>, 'cuaderno'>;
