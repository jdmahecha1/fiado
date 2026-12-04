import { useRef, useState } from 'react';
import { cuadernoDeEjemplo } from '../dominio/ejemplo';
import { aTexto, cuadernoVacio, leerRespaldo, nombreRespaldo, type Cuaderno } from '../dominio/respaldo';
import type { Acciones } from '../datos/useCuaderno';

interface Props {
  cuaderno: Cuaderno;
  acciones: Acciones;
  volver: () => void;
}

/** Nombre de la tienda, respaldo en archivo, cargar un respaldo y empezar de cero. */
export function Ajustes({ cuaderno, acciones, volver }: Props) {
  const [tienda, setTienda] = useState(cuaderno.tienda);
  const [mensaje, setMensaje] = useState('');
  const archivo = useRef<HTMLInputElement>(null);

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([aTexto(cuaderno)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreRespaldo();
    a.click();
    URL.revokeObjectURL(url);
    setMensaje('Respaldo descargado. Guárdelo en Drive o envíeselo por WhatsApp.');
  };

  const cargarArchivo = async (f: File) => {
    const r = leerRespaldo(await f.text());
    if (!r.ok) return setMensaje(r.error);
    if (!confirm(`¿Cambiar el cuaderno actual por el del respaldo (${r.cuaderno.clientes.length} clientes)?`)) return;
    acciones.reemplazar(r.cuaderno);
    setTienda(r.cuaderno.tienda);
    setMensaje('Respaldo cargado.');
  };

  return (
    <>
      <header className="cabeza cabeza-ficha">
        <button className="boton-icono" onClick={volver} aria-label="Volver al cuaderno">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="nombre-cliente">Ajustes</h1>
        <span />
      </header>

      <section className="bloque">
        <label className="campo">
          <span>Nombre de la tienda (sale en el recordatorio)</span>
          <input value={tienda} onChange={(e) => setTienda(e.target.value)} onBlur={() => acciones.ponerTienda(tienda)} maxLength={50} placeholder="Ej: Tienda La Esquina" />
        </label>
      </section>

      <section className="bloque">
        <h2 className="subtitulo">Respaldo</h2>
        <p className="nota-suave">
          El cuaderno vive solo en este celular. Descargue un respaldo de vez en cuando por si se pierde o se daña el teléfono.
        </p>
        <button className="principal" onClick={descargar}>
          Descargar respaldo
        </button>
        <button className="secundario" onClick={() => archivo.current?.click()}>
          Cargar un respaldo
        </button>
        <input
          ref={archivo}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void cargarArchivo(f);
            e.target.value = '';
          }}
        />
      </section>

      {mensaje && (
        <p className="mensaje" role="status">
          {mensaje}
        </p>
      )}

      <section className="bloque">
        <h2 className="subtitulo">Empezar de nuevo</h2>
        <button
          className="secundario"
          onClick={() => {
            if (confirm('¿Cargar la tienda de ejemplo? Se reemplaza lo que hay ahora.')) {
              acciones.reemplazar(cuadernoDeEjemplo());
              volver();
            }
          }}
        >
          Cargar la tienda de ejemplo
        </button>
        <button
          className="peligro"
          onClick={() => {
            if (confirm('¿Borrar todo el cuaderno? Esto no se puede deshacer. Descargue un respaldo antes si lo necesita.')) {
              acciones.reemplazar(cuadernoVacio());
              volver();
            }
          }}
        >
          Borrar todo el cuaderno
        </button>
      </section>

      <p className="pie">
        Fiado v{__VERSION__} · por toriikarii · Sus datos no salen de este celular.
      </p>
    </>
  );
}
