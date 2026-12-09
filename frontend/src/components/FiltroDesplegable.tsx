import { useEffect, useRef } from 'react';

export interface OpcionFiltro {
  value: string;
  label: string;
}

interface FiltroDesplegableProps {
  etiqueta: string;
  opciones: readonly OpcionFiltro[];
  seleccionados: string[];
  abierto: boolean;
  onToggleAbierto: () => void;
  onCerrar: () => void;
  onToggleOpcion: (value: string) => void;
  onLimpiar: () => void;
  mensajeVacio?: string;
}

export const FiltroDesplegable = ({
  etiqueta,
  opciones,
  seleccionados,
  abierto,
  onToggleAbierto,
  onCerrar,
  onToggleOpcion,
  onLimpiar,
  mensajeVacio = 'Sin opciones disponibles',
}: FiltroDesplegableProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onCerrar();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCerrar();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [abierto, onCerrar]);

  const tieneSeleccion = seleccionados.length > 0;

  return (
    <div className="filtro-desplegable" ref={containerRef}>
      <button
        type="button"
        className={`btn-filtro ${abierto || tieneSeleccion ? 'activo' : ''}`}
        aria-expanded={abierto}
        aria-haspopup="listbox"
        onClick={onToggleAbierto}
      >
        <span>
          {etiqueta}
          {tieneSeleccion ? ` (${seleccionados.length})` : ''}
        </span>
        <span className={`filtro-caret ${abierto ? 'abierto' : ''}`} aria-hidden="true">
          ▾
        </span>
      </button>

      {abierto && (
        <div className="filtro-menu" role="listbox" aria-label={`Filtrar por ${etiqueta}`}>
          <div className="filtro-menu-header">
            <span className="filtro-menu-titulo">{etiqueta}</span>
            <button
              type="button"
              className="btn-limpiar-filtro"
              onClick={onLimpiar}
              disabled={!tieneSeleccion}
            >
              Limpiar
            </button>
          </div>

          {opciones.length === 0 ? (
            <p className="filtro-sin-opciones">{mensajeVacio}</p>
          ) : (
            <div className="filtro-opciones-lista">
              {opciones.map((opcion) => {
                const marcado = seleccionados.includes(opcion.value);
                return (
                  <label key={opcion.value} className="filtro-opcion-item">
                    <input
                      type="checkbox"
                      className="filtro-checkbox"
                      checked={marcado}
                      onChange={() => onToggleOpcion(opcion.value)}
                    />
                    <span className="filtro-opcion-texto">{opcion.label}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
