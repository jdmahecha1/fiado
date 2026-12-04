import { useEffect, useRef, useState } from 'react';
import { leerValor, pesos, telefonoWhatsApp, type Cliente } from '../dominio/cuentas';

interface Props {
  cliente?: Cliente;
  cerrar: () => void;
  guardar: (datos: Omit<Cliente, 'id' | 'creado'>) => void;
  borrar?: () => void;
}

/** Agregar o editar un cliente: nombre, celular y límite de fiado. */
export function FormCliente({ cliente, cerrar, guardar, borrar }: Props) {
  const [nombre, setNombre] = useState(cliente?.nombre ?? '');
  const [telefono, setTelefono] = useState(cliente?.telefono ?? '');
  const [limite, setLimite] = useState(cliente?.limite ? String(cliente.limite) : '');
  const [error, setError] = useState('');
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return setError('Escriba el nombre o como le dicen.');
    if (telefono.trim() && !telefonoWhatsApp(telefono)) return setError('El celular debe tener 10 números y empezar por 3.');
    const lim = limite.trim() ? leerValor(limite) : undefined;
    if (limite.trim() && !lim) return setError('El límite debe ser un valor, por ejemplo 50.000.');
    guardar({ nombre: nombre.trim(), ...(telefono.trim() ? { telefono: telefono.trim() } : {}), ...(lim ? { limite: lim } : {}) });
  };

  return (
    <dialog ref={dialogo} className="hoja" onClose={cerrar} aria-labelledby="titulo-cliente">
      <form onSubmit={enviar}>
        <h2 id="titulo-cliente">{cliente ? 'Editar cliente' : 'Nuevo cliente'}</h2>
        <label className="campo">
          <span>Nombre o como le dicen</span>
          <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Ej: Doña Marta" />
        </label>
        <label className="campo">
          <span>Celular (opcional, para WhatsApp)</span>
          <input inputMode="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 123 4567" />
        </label>
        <label className="campo">
          <span>Hasta cuánto le fía (opcional)</span>
          <input inputMode="decimal" value={limite} onChange={(e) => setLimite(e.target.value)} placeholder="Ej: 50.000" />
        </label>
        {limite.trim() && leerValor(limite) && <p className="vista-valor">{pesos(leerValor(limite)!)}</p>}
        {error && <p className="error">{error}</p>}
        <div className="botones-hoja">
          <button type="button" className="secundario" onClick={() => dialogo.current?.close()}>
            Cancelar
          </button>
          <button type="submit" className="principal">
            Guardar
          </button>
        </div>
        {borrar && (
          <button
            type="button"
            className="peligro"
            onClick={() => {
              if (confirm(`¿Borrar a ${cliente?.nombre} y todas sus anotaciones? Esto no se puede deshacer.`)) borrar();
            }}
          >
            Borrar cliente
          </button>
        )}
      </form>
    </dialog>
  );
}
