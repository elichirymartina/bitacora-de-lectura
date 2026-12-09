import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { libroService } from './api/libroService';
import type { Libro } from './types/libro';
import { LibroForm } from './components/LibroForm';
import { FiltroDesplegable } from './components/FiltroDesplegable';
import { LibroIcono } from './components/LibroIcono';
import { FORMATOS_DISPONIBLES, extraerAnio, filtrarLibros, ordenarLibros } from './utils/filtrarLibros';
import './App.css';

const LIBROS_POR_PAGINA = 12;

function obtenerItemsPaginacion(paginaActual: number, totalPaginas: number): (number | 'ellipsis-izq' | 'ellipsis-der')[] {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, index) => index + 1);
  }

  const items: (number | 'ellipsis-izq' | 'ellipsis-der')[] = [1];

  if (paginaActual > 3) {
    items.push('ellipsis-izq');
  }

  const inicio = Math.max(2, paginaActual - 1);
  const fin = Math.min(totalPaginas - 1, paginaActual + 1);

  for (let i = inicio; i <= fin; i++) {
    items.push(i);
  }

  if (paginaActual < totalPaginas - 2) {
    items.push('ellipsis-der');
  }

  items.push(totalPaginas);
  return items;
}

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
  const [paginaActual, setPaginaActual] = useState<number>(1);
  const anioActualSistema = new Date().getFullYear();
  const [anioSeleccionado, setAnioSeleccionado] = useState<number>(anioActualSistema);

  const listadoRef = useRef<HTMLElement>(null);

  const cargarLibros = async () => {
    try {
      setCargando(true);
      const data = await libroService.obtenerTodos();
      const ordenados = ordenarLibros(data);
      setLibros(ordenados);

      const filtrados = filtrarLibros(ordenados, {
        busqueda: busquedaDebounced,
        generos: generosSeleccionados,
        formatos: formatosSeleccionados,
      });
      const nuevoTotalPaginas = Math.max(1, Math.ceil(filtrados.length / LIBROS_POR_PAGINA));
      setPaginaActual((prev) => Math.min(prev, nuevoTotalPaginas));
    } catch (error) {
      console.error('Error al conectar con la API:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarLibros();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (busqueda === busquedaDebounced) {
      return;
    }

    const timer = window.setTimeout(() => {
      setBusquedaDebounced(busqueda);
      setPaginaActual(1);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [busqueda, busquedaDebounced]);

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

  const aniosDisponibles = useMemo(() => {
    const anios = new Set<number>([anioActualSistema]);
    for (const libro of libros) {
      const anio = extraerAnio(libro.anioLectura);
      if (anio !== null) {
        anios.add(anio);
      }
    }
    return Array.from(anios).sort((a, b) => b - a);
  }, [libros, anioActualSistema]);

  const anioContadorActivo = aniosDisponibles.includes(anioSeleccionado)
    ? anioSeleccionado
    : anioActualSistema;

  const estadisticasAnio = useMemo(() => {
    const librosDelAnio = libros.filter(
      (libro) => extraerAnio(libro.anioLectura) === anioContadorActivo
    );
    const registrados = librosDelAnio.length;
    const terminados = librosDelAnio.filter((libro) => libro.finalizado).length;
    return { registrados, terminados };
  }, [libros, anioContadorActivo]);

  const librosFiltrados = useMemo(
    () =>
      filtrarLibros(libros, {
        busqueda: busquedaDebounced,
        generos: generosSeleccionados,
        formatos: formatosSeleccionados,
      }),
    [libros, busquedaDebounced, generosSeleccionados, formatosSeleccionados]
  );

  const totalPaginas = Math.max(1, Math.ceil(librosFiltrados.length / LIBROS_POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const librosPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * LIBROS_POR_PAGINA;
    return librosFiltrados.slice(inicio, inicio + LIBROS_POR_PAGINA);
  }, [librosFiltrados, paginaSegura]);

  const itemsPaginacion = useMemo(
    () => obtenerItemsPaginacion(paginaSegura, totalPaginas),
    [paginaSegura, totalPaginas]
  );

  const hayFiltrosActivos =
    busquedaDebounced.trim().length > 0 ||
    generosSeleccionados.length > 0 ||
    formatosSeleccionados.length > 0;

  const toggleGenero = (genero: string) => {
    setGenerosSeleccionados((prev) =>
      prev.includes(genero) ? prev.filter((item) => item !== genero) : [...prev, genero]
    );
    setPaginaActual(1);
  };

  const toggleFormato = (formato: string) => {
    const valor = formato as Libro['formato'];
    setFormatosSeleccionados((prev) =>
      prev.includes(valor) ? prev.filter((item) => item !== valor) : [...prev, valor]
    );
    setPaginaActual(1);
  };

  const limpiarTodosLosFiltros = () => {
    setBusqueda('');
    setBusquedaDebounced('');
    setGenerosSeleccionados([]);
    setFormatosSeleccionados([]);
    setDesplegableAbierto(null);
    setPaginaActual(1);
  };

  const cambiarPagina = (nuevaPagina: number) => {
    const destino = Math.max(1, Math.min(nuevaPagina, totalPaginas));
    if (destino === paginaSegura) {
      return;
    }
    setPaginaActual(destino);
    const top = Math.max(0, (listadoRef.current?.offsetTop ?? 0) - 20);
    window.scrollTo({ top, behavior: 'smooth' });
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

      <main className="bitacora-main" ref={listadoRef}>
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
                  setPaginaActual(1);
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
            onLimpiar={() => {
              setGenerosSeleccionados([]);
              setPaginaActual(1);
            }}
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
            onLimpiar={() => {
              setFormatosSeleccionados([]);
              setPaginaActual(1);
            }}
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
            <span>En </span>
            <span className="anio-selector-wrapper">
              <select
                className="anio-selector-inline"
                aria-label="Seleccionar año para estadísticas"
                value={anioContadorActivo}
                onChange={(e) => setAnioSeleccionado(Number(e.target.value))}
              >
                {aniosDisponibles.map((anio) => (
                  <option key={anio} value={anio}>
                    {anio}
                  </option>
                ))}
              </select>
              <span className="anio-selector-caret" aria-hidden="true">
                ▾
              </span>
            </span>
            <span>
              {`: ${estadisticasAnio.registrados} ${
                estadisticasAnio.registrados === 1 ? 'libro registrado' : 'libros registrados'
              } 🖋 · ${estadisticasAnio.terminados} ${
                estadisticasAnio.terminados === 1 ? 'terminado' : 'terminados'
              } 🗸`}
              {hayFiltrosActivos
                ? ` · ${librosFiltrados.length} ${
                    librosFiltrados.length === 1 ? 'coincidencia' : 'coincidencias'
                  }`
                : ''}
            </span>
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
          <>
            <div className="libros-list">
              {librosPaginados.map((libro) => (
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

            {librosFiltrados.length > LIBROS_POR_PAGINA && (
              <nav className="paginacion-container" aria-label="Paginación de libros">
                <div className="paginacion-controles">
                  <button
                    type="button"
                    className="btn-paginacion"
                    onClick={() => cambiarPagina(paginaSegura - 1)}
                    disabled={paginaSegura <= 1}
                  >
                    ‹ Anterior
                  </button>

                  <div className="paginacion-numeros">
                    {itemsPaginacion.map((item) =>
                      typeof item === 'number' ? (
                        <button
                          key={item}
                          type="button"
                          className={`btn-paginacion btn-paginacion-numero ${
                            item === paginaSegura ? 'activa' : ''
                          }`}
                          aria-current={item === paginaSegura ? 'page' : undefined}
                          onClick={() => cambiarPagina(item)}
                        >
                          {item}
                        </button>
                      ) : (
                        <span key={item} className="paginacion-ellipsis" aria-hidden="true">
                          …
                        </span>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn-paginacion"
                    onClick={() => cambiarPagina(paginaSegura + 1)}
                    disabled={paginaSegura >= totalPaginas}
                  >
                    Siguiente ›
                  </button>
                </div>

                <p className="paginacion-info">
                  Página {paginaSegura} de {totalPaginas}
                </p>
              </nav>
            )}
          </>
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