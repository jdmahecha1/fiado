import { useState } from 'react';
import { cuadernoDeEjemplo } from './dominio/ejemplo';
import { useCuaderno } from './datos/useCuaderno';
import { Ajustes } from './ui/Ajustes';
import { Ficha } from './ui/Ficha';
import { FormCliente } from './ui/FormCliente';
import { Lista } from './ui/Lista';
import { useNavegacion } from './ui/navegacion';

export default function App() {
  const { cuaderno, ...acciones } = useCuaderno();
  const { vista, ir, volver } = useNavegacion();
  const [formulario, setFormulario] = useState<'nuevo' | 'editar' | null>(null);

  if (!cuaderno) return <main className="app cargando" aria-busy="true" />;

  const cliente = vista.nombre === 'cliente' ? cuaderno.clientes.find((c) => c.id === vista.id) : undefined;

  return (
    <main className="app">
      {vista.nombre === 'ajustes' ? (
        <Ajustes cuaderno={cuaderno} acciones={acciones} volver={volver} />
      ) : cliente ? (
        <Ficha cuaderno={cuaderno} cliente={cliente} acciones={acciones} volver={volver} editar={() => setFormulario('editar')} />
      ) : (
        <Lista cuaderno={cuaderno} ir={ir} nuevoCliente={() => setFormulario('nuevo')} probarEjemplo={() => acciones.reemplazar(cuadernoDeEjemplo())} />
      )}

      {formulario === 'nuevo' && (
        <FormCliente
          cerrar={() => setFormulario(null)}
          guardar={(datos) => {
            const id = acciones.agregarCliente(datos);
            setFormulario(null);
            ir({ nombre: 'cliente', id });
          }}
        />
      )}
      {formulario === 'editar' && cliente && (
        <FormCliente
          cliente={cliente}
          cerrar={() => setFormulario(null)}
          guardar={(datos) => {
            acciones.editarCliente(cliente.id, datos);
            setFormulario(null);
          }}
          borrar={() => {
            acciones.borrarCliente(cliente.id);
            setFormulario(null);
            volver();
          }}
        />
      )}
    </main>
  );
}
