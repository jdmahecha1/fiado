import { useEffect, useRef, useState } from 'react';
import { leerValor, pesos, primerNombre, type Cliente, type TipoMovimiento } from '../dominio/cuentas';

interface Props {
  tipo: TipoMovimiento;
  cliente: Cliente;
  deuda: number;
  cerrar: () => void;
  guardar: (valor: number, nota: string) => void;
}

const NOTAS_FIADO = ['Mercado', 'Pan y leche', 'Huevos', 'Gaseosas', 'Cerveza', 'Aseo'];
const NOTAS_ABONO = ['Efectivo', 'Nequi', 'Daviplata', 'Transferencia'];

/** La hoja que sale desde abajo para anotar un fiado o un abono. */
export function Anotar({ tipo, cliente, deuda, cerrar, guardar }: Props) {
  const [texto, setTexto] = useState('');
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const dialogo = useRef<HTMLDialogElement>(null);
  const valor = leerValor(texto);

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valor) {
      setError('Escriba un valor, por ejemplo 12.500 o 20 mil.');
      return;
    }
    guardar(valor, nota);
  };

  const esFiado = tipo === 'fiado';
  return (
    <dialog ref={dialogo} className="hoja" onClose={cerrar} aria-labelledby="titulo-anotar">
      <form onSubmit={enviar}>
        <h2 id="titulo-anotar">
          {esFiado ? 'Fiado a' : 'Abono de'} {primerNombre(cliente.nombre)}
        </h2>
        <label className="campo">
          <span>¿Cuánto?</span>
          <input
            autoFocus
            inputMode="decimal"
            placeholder="Ej: 12.500"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby="vista-valor"
          />
        </label>
        <p id="vista-valor" className={error ? 'error' : 'vista-valor'}>
          {error || (valor ? pesos(valor) : ' ')}
        </p>
        {!esFiado && deuda > 0 && (
          <button type="button" className="chip" onClick={() => setTexto(String(deuda))}>
            Pagó todo: {pesos(deuda)}
          </button>
        )}

        <label className="campo">
          <span>{esFiado ? '¿Qué se llevó?' : '¿Cómo pagó?'} (opcional)</span>
          <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={80} />
        </label>
        <div className="chips">
          {(esFiado ? NOTAS_FIADO : NOTAS_ABONO).map((n) => (
            <button type="button" key={n} className={`chip ${nota === n ? 'activo' : ''}`} onClick={() => setNota(n)}>
              {n}
            </button>
          ))}
        </div>

        <div className="botones-hoja">
          <button type="button" className="secundario" onClick={() => dialogo.current?.close()}>
            Cancelar
          </button>
          <button type="submit" className={esFiado ? 'principal' : 'abono'}>
            {esFiado ? 'Anotar fiado' : 'Anotar abono'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
