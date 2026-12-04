import { useMemo, useState } from 'react';
import { enlaceWhatsApp, mensajeCobro, pesos, saldo, type Cliente, type TipoMovimiento } from '../dominio/cuentas';
import type { Cuaderno } from '../dominio/respaldo';
import type { Acciones } from '../datos/useCuaderno';
import { Anotar } from './Anotar';

interface Props {
  cuaderno: Cuaderno;
  cliente: Cliente;
  acciones: Acciones;
  volver: () => void;
  editar: () => void;
}

const fechaCorta = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** La cuenta de un cliente: cuánto debe, anotar fiado o abono, cobrar por WhatsApp e historial. */
export function Ficha({ cuaderno, cliente, acciones, volver, editar }: Props) {
  const [anotando, setAnotando] = useState<TipoMovimiento | null>(null);
  const movs = useMemo(
    () => cuaderno.movimientos.filter((m) => m.clienteId === cliente.id).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [cuaderno, cliente.id],
  );
  const deuda = saldo(movs, cliente.id);
  const pasado = cliente.limite !== undefined && deuda > cliente.limite;
  const wa = deuda > 0 && cliente.telefono ? enlaceWhatsApp(cliente.telefono, mensajeCobro(cliente, deuda, cuaderno.tienda)) : null;

  return (
    <>
      <header className="cabeza cabeza-ficha">
        <button className="boton-icono" onClick={volver} aria-label="Volver al cuaderno">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="nombre-cliente">{cliente.nombre}</h1>
        <button className="enlace" onClick={editar}>
          Editar
        </button>
      </header>

      <section className={`saldo ${deuda <= 0 ? 'al-dia' : ''}`} aria-live="polite">
        <p>{deuda > 0 ? 'Debe' : deuda < 0 ? 'Tiene a favor' : 'Está al día'}</p>
        <strong>{pesos(Math.abs(deuda))}</strong>
        {cliente.limite !== undefined && (
          <span className={pasado ? 'aviso-limite' : ''}>
            {pasado ? `Pasó su límite de ${pesos(cliente.limite)}` : `Límite: ${pesos(cliente.limite)}`}
          </span>
        )}
      </section>

      <div className="acciones-cuenta">
        <button className="principal" onClick={() => setAnotando('fiado')}>
          Anotar fiado
        </button>
        <button className="abono" onClick={() => setAnotando('abono')}>
          Anotar abono
        </button>
      </div>

      {wa && (
        <a className="whatsapp" href={wa} target="_blank" rel="noopener noreferrer">
          Recordarle por WhatsApp
        </a>
      )}
      {deuda > 0 && !cliente.telefono && <p className="nota-suave">Agregue su celular en «Editar» para recordarle por WhatsApp.</p>}

      <h2 className="subtitulo">Historial</h2>
      {movs.length === 0 ? (
        <p className="nota-suave">Todavía no hay anotaciones.</p>
      ) : (
        <ul className="historial">
          {movs.map((m) => (
            <li key={m.id} className={`mov-${m.tipo}`}>
              <div>
                <span className="hist-nota">{m.nota || (m.tipo === 'fiado' ? 'Fiado' : 'Abono')}</span>
                <span className="hist-fecha">{fechaCorta.format(new Date(m.fecha))}</span>
              </div>
              <span className="hist-valor">
                {m.tipo === 'fiado' ? '+' : '−'}
                {pesos(m.valor)}
              </span>
              <button
                className="borrar"
                aria-label={`Borrar ${m.tipo} de ${pesos(m.valor)}`}
                onClick={() => {
                  if (confirm(`¿Borrar esta anotación de ${pesos(m.valor)}?`)) acciones.borrarMovimiento(m.id);
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {anotando && (
        <Anotar
          tipo={anotando}
          cliente={cliente}
          deuda={deuda}
          cerrar={() => setAnotando(null)}
          guardar={(valor, nota) => {
            acciones.anotar(cliente.id, anotando, valor, nota);
            setAnotando(null);
          }}
        />
      )}
    </>
  );
}
