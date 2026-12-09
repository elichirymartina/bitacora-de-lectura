import { useState, useEffect, useMemo, useCallback } from 'react';
import { libroService } from './api/libroService';
import type { Libro } from './types/libro';
import { LibroForm } from './components/LibroForm';
import { FiltroDesplegable } from './components/FiltroDesplegable';
import { LibroIcono } from './components/LibroIcono';
import { FORMATOS_DISPONIBLES, filtrarLibros } from './utils/filtrarLibros';
import './App.css';

function App() {
  const [libros, setLibros] = useState<Libro[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [mostrarModal, setMostrarModal] = useState<boolean>(false);
  const [libroSeleccionado, setLibroSeleccionado] = useState<Libro | null>(null);

  const [busqueda, setBusqueda] = useState<string>('');
  const [busquedaDebounced, setBusquedaDebounced] = useState<string>('');
  const [generosSeleccionados, setGenerosSeleccionados] = useState<string[]>([]);
  const [formatosSeleccionados, setFormatosSeleccionados] = useState<Libro['formato'][]>([]);
  const [desplegableAbierto, setDesplegableAbierto] = useState<'genero' | 'formato' | null>(null);

  const cargarLibros = async () => {
    try {
      setCargando(true);
      const data = await libroService.obtenerTodos();
      setLibros(data);
    } catch (error) {
      console.error('Error al conectar con la API:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarLibros();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBusquedaDebounced(busqueda);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [busqueda]);

  const autoresExistentes = useMemo(
    () =>
      Array.from(
        new Set(
          libros
            .map((l) => l.autor?.nombre)
            .filter((nombre): nombre is string => Boolean(nombre))
        )
      ),
    [libros]
  );

  const generosExistentes = useMemo(
    () =>
      Array.from(
        new Set(
          libros
            .map((l) => l.genero?.descripcion)
            .filter((descripcion): descripcion is string => Boolean(descripcion))
        )
      ).sort((a, b) => a.localeCompare(b, 'es')),
    [libros]
  );

  const opcionesGenero = useMemo(
    () => generosExistentes.map((descripcion) => ({ value: descripcion, label: descripcion })),
    [generosExistentes]
  );

  const librosFiltrados = useMemo(
    () =>
      filtrarLibros(libros, {
        busqueda: busquedaDebounced,
        generos: generosSeleccionados,
        formatos: formatosSeleccionados,
      }),
    [libros, busquedaDebounced, generosSeleccionados, formatosSeleccionados]
  );

  const hayFiltrosActivos =
    busquedaDebounced.trim().length > 0 ||
    generosSeleccionados.length > 0 ||
    formatosSeleccionados.length > 0;

  const toggleGenero = (genero: string) => {
    setGenerosSeleccionados((prev) =>
      prev.includes(genero) ? prev.filter((item) => item !== genero) : [...prev, genero]
    );
  };

  const toggleFormato = (formato: string) => {
    const valor = formato as Libro['formato'];
    setFormatosSeleccionados((prev) =>
      prev.includes(valor) ? prev.filter((item) => item !== valor) : [...prev, valor]
    );
  };

  const limpiarTodosLosFiltros = () => {
    setBusqueda('');
    setBusquedaDebounced('');
    setGenerosSeleccionados([]);
    setFormatosSeleccionados([]);
    setDesplegableAbierto(null);
  };

  const cerrarDesplegable = useCallback(() => {
    setDesplegableAbierto(null);
  }, []);

  const renderizarEstrellas = (cantidad: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <span key={index} className={`estrella-lista ${index < cantidad ? 'activa' : 'inactiva'}`}>
        ★
      </span>
    ));
  };

  return (
    <div className="bitacora-container">
      <header className="bitacora-header">
        <div className="header-box">
          <span className="header-icon">
            <LibroIcono size={38} />
          </span>
          <h1>Mi Bitácora de Lectura</h1>
          <p className="subtitle">Seguimiento y análisis de libros</p>
        </div>
      </header>

      <main className="bitacora-main">
        <div className="action-area">
          <div className="search-input-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por título, autor, personaje, cita o reseña..."
              aria-label="Buscar libros"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            {busqueda && (
              <button
                type="button"
                className="btn-clear-search"
                aria-label="Limpiar búsqueda"
                onClick={() => {
                  setBusqueda('');
                  setBusquedaDebounced('');
                }}
              >
                ×
              </button>
            )}
          </div>

          <FiltroDesplegable
            etiqueta="Género"
            opciones={opcionesGenero}
            seleccionados={generosSeleccionados}
            abierto={desplegableAbierto === 'genero'}
            onToggleAbierto={() =>
              setDesplegableAbierto((prev) => (prev === 'genero' ? null : 'genero'))
            }
            onCerrar={cerrarDesplegable}
            onToggleOpcion={toggleGenero}
            onLimpiar={() => setGenerosSeleccionados([])}
            mensajeVacio="Sin géneros registrados"
          />

          <FiltroDesplegable
            etiqueta="Formato"
            opciones={FORMATOS_DISPONIBLES}
            seleccionados={formatosSeleccionados}
            abierto={desplegableAbierto === 'formato'}
            onToggleAbierto={() =>
              setDesplegableAbierto((prev) => (prev === 'formato' ? null : 'formato'))
            }
            onCerrar={cerrarDesplegable}
            onToggleOpcion={toggleFormato}
            onLimpiar={() => setFormatosSeleccionados([])}
          />

          <button
            type="button"
            className="btn-registrar"
            onClick={() => {
              setLibroSeleccionado(null);
              setMostrarModal(true);
            }}
          >
            <span className="plus-icon">+</span> Registrar libro
          </button>
        </div>

        {!cargando && libros.length > 0 && (
          <p className="contador-libros">
            {hayFiltrosActivos
              ? `Mostrando ${librosFiltrados.length} de ${libros.length} ${libros.length === 1 ? 'libro registrado' : 'libros registrados'}`
              : `${libros.length} ${libros.length === 1 ? 'libro registrado' : 'libros registrados'} `}
          </p>
        )}

        {cargando ? (
          <div className="loading-state">Cargando tu bitácora...</div>
        ) : libros.length === 0 ? (
          <div className="empty-state">
            <p>No se encontraron libros en la bitácora.</p>
            <p className="empty-call">¿Qué te parece registrar tu primer libro?</p>
          </div>
        ) : librosFiltrados.length === 0 ? (
          <div className="empty-state">
            <p>No se encontraron libros que coincidan con tu búsqueda o los filtros seleccionados.</p>
            <button
              type="button"
              className="btn-ver-mas btn-reset-filtros"
              onClick={limpiarTodosLosFiltros}
            >
              Limpiar búsqueda y filtros
            </button>
          </div>
        ) : (
          <div className="libros-list">
            {librosFiltrados.map((libro) => (
              <div key={libro.idLibro} className="libro-card">
                <div className="card-info">
                  <h3 className="libro-titulo">{libro.titulo}</h3>
                  <p className="libro-meta">
                    {libro.autor?.nombre} •{' '}
                    <span className="libro-anio">{libro.anioLectura?.split('-')[0]}</span>
                  </p>
                </div>

                <div className="card-actions">
                  <div className="stars-display">{renderizarEstrellas(libro.estrellas)}</div>
                  <button
                    type="button"
                    className="btn-ver-mas"
                    onClick={() => {
                      setLibroSeleccionado(libro);
                      setMostrarModal(true);
                    }}
                  >
                    <LibroIcono size={16} /> Ver más
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {mostrarModal && (
        <LibroForm
          tituloModal={libroSeleccionado ? 'Detalle del libro' : 'Registrar libro'}
          textoBoton={libroSeleccionado ? 'Modificar' : 'Registrar libro'}
          libro={libroSeleccionado}
          autoresExistentes={autoresExistentes}
          generosExistentes={generosExistentes}
          onClose={() => {
            setMostrarModal(false);
            setLibroSeleccionado(null);
            cargarLibros();
          }}
        />
      )}
    </div>
  );
}

export default App;