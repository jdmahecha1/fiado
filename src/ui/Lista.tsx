import { useMemo, useState } from 'react';
import { haceCuanto, pesos, resumen, totalPorCobrar } from '../dominio/cuentas';
import type { Cuaderno } from '../dominio/respaldo';
import type { Vista } from './navegacion';

interface Props {
  cuaderno: Cuaderno;
  ir: (v: Vista) => void;
  nuevoCliente: () => void;
  probarEjemplo: () => void;
}

/** La lista del cuaderno: quién debe y cuánto, los que más deben primero. */
export function Lista({ cuaderno, ir, nuevoCliente, probarEjemplo }: Props) {
  const [buscar, setBuscar] = useState('');
  const filas = useMemo(() => resumen(cuaderno.clientes, cuaderno.movimientos), [cuaderno]);
  const total = totalPorCobrar(filas);
  const visibles = useMemo(() => {
    const q = buscar.trim().toLocaleLowerCase('es');
    return q ? filas.filter((f) => f.cliente.nombre.toLocaleLowerCase('es').includes(q)) : filas;
  }, [filas, buscar]);
  const deben = filas.filter((f) => f.saldo > 0).length;

  return (
    <>
      <header className="cabeza">
        <div>
          <p className="tienda">{cuaderno.tienda || 'Mi tienda'}</p>
          <h1>Fiado</h1>
        </div>
        <button className="boton-icono" onClick={() => ir({ nombre: 'ajustes' })} aria-label="Ajustes">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8.6-2.1-1.8-.3a7 7 0 0 1-.7 1.7l1.1 1.5-1.8 1.8-1.5-1.1a7 7 0 0 1-1.7.7l-.3 1.8h-2.6l-.3-1.8a7 7 0 0 1-1.7-.7l-1.5 1.1-1.8-1.8 1.1-1.5a7 7 0 0 1-.7-1.7l-1.8-.3v-2.6l1.8-.3a7 7 0 0 1 .7-1.7L5.5 6.7l1.8-1.8 1.5 1.1a7 7 0 0 1 1.7-.7l.3-1.8h2.6l.3 1.8a7 7 0 0 1 1.7.7l1.5-1.1 1.8 1.8-1.1 1.5a7 7 0 0 1 .7 1.7l1.8.3v2.6Z" />
          </svg>
        </button>
      </header>

      {cuaderno.clientes.length === 0 ? (
        <section className="vacio">
          <h2>El cuaderno está en blanco</h2>
          <p>Anote aquí a quién le fía y cuánto. Todo queda guardado en este celular, también sin internet.</p>
          <button className="principal" onClick={nuevoCliente}>
            Agregar el primer cliente
          </button>
          <button className="secundario" onClick={probarEjemplo}>
            Probar con una tienda de ejemplo
          </button>
        </section>
      ) : (
        <>
          <section className="total" aria-label="Total por cobrar">
            <p>Por cobrar</p>
            <strong>{pesos(total)}</strong>
            <span>
              {deben === 0 ? 'Nadie le debe. Todo al día.' : `${deben} ${deben === 1 ? 'persona le debe' : 'personas le deben'}`}
            </span>
          </section>

          <label className="buscar">
            <span className="oculto">Buscar cliente</span>
            <input type="search" placeholder="Buscar cliente" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          </label>

          <ul className="clientes">
            {visibles.map((f) => (
              <li key={f.cliente.id}>
                <button className="fila" onClick={() => ir({ nombre: 'cliente', id: f.cliente.id })}>
                  <span className="fila-nombre">
                    {f.cliente.nombre}
                    {f.pasado && <span className="etiqueta-limite">Pasó el límite</span>}
                  </span>
                  <span className={`fila-saldo ${f.saldo <= 0 ? 'al-dia' : ''}`}>{f.saldo > 0 ? pesos(f.saldo) : f.saldo < 0 ? `A favor ${pesos(-f.saldo)}` : 'Al día'}</span>
                  <span className="fila-detalle">
                    {f.saldo > 0
                      ? f.ultimoAbono
                        ? `Último abono ${haceCuanto(f.ultimoAbono)}`
                        : 'No ha abonado'
                      : f.ultimo
                        ? `Última anotación ${haceCuanto(f.ultimo)}`
                        : 'Sin anotaciones'}
                  </span>
                </button>
              </li>
            ))}
            {visibles.length === 0 && <li className="sin-resultados">Nadie se llama así en el cuaderno.</li>}
          </ul>

          <button className="flotante" onClick={nuevoCliente}>
            + Cliente
          </button>
        </>
      )}
    </>
  );
}
