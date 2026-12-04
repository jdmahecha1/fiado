import { useCallback, useEffect, useState } from 'react';

/** Las pantallas de la app. Se guardan en el historial para que el botón de atrás funcione. */
export type Vista = { nombre: 'lista' } | { nombre: 'cliente'; id: string } | { nombre: 'ajustes' };

export function useNavegacion() {
  const [vista, setVista] = useState<Vista>(() => (history.state as Vista | null) ?? { nombre: 'lista' });

  useEffect(() => {
    if (!history.state) history.replaceState({ nombre: 'lista' } satisfies Vista, '');
    const alVolver = (e: PopStateEvent) => setVista((e.state as Vista | null) ?? { nombre: 'lista' });
    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, []);

  const ir = useCallback((v: Vista) => {
    history.pushState(v, '');
    setVista(v);
    window.scrollTo(0, 0);
  }, []);

  const volver = useCallback(() => {
    if (history.length > 1 && history.state && (history.state as Vista).nombre !== 'lista') history.back();
    else setVista({ nombre: 'lista' });
  }, []);

  return { vista, ir, volver };
}
