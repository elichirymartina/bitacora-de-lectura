import type { Libro } from '../types/libro';

export interface OpcionFormato {
  value: Libro['formato'];
  label: string;
}

export const FORMATOS_DISPONIBLES: readonly OpcionFormato[] = [
  { value: 'FISICO', label: 'Físico' },
  { value: 'DIGITAL', label: 'Digital' },
  { value: 'AUDIOLIBRO', label: 'Audiolibro' },
];

export interface CriteriosFiltroLibros {
  busqueda: string;
  generos: string[];
  formatos: Libro['formato'][];
}

export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function extraerAnio(anioLectura?: string | null): number | null {
  if (!anioLectura) {
    return null;
  }
  const match = /^(\d{4})/.exec(anioLectura.trim());
  if (!match) {
    return null;
  }
  const anio = Number(match[1]);
  return Number.isFinite(anio) ? anio : null;
}

export function ordenarLibros(libros: Libro[]): Libro[] {
  return [...libros].sort((a, b) => {
    const anioA = extraerAnio(a.anioLectura);
    const anioB = extraerAnio(b.anioLectura);

    if (anioA !== anioB) {
      if (anioA === null) return 1;
      if (anioB === null) return -1;
      return anioB - anioA;
    }

    const cmpTitulo = (a.titulo ?? '').localeCompare(b.titulo ?? '', 'es', {
      sensitivity: 'base',
    });
    if (cmpTitulo !== 0) {
      return cmpTitulo;
    }

    return (a.idLibro ?? 0) - (b.idLibro ?? 0);
  });
}

export function filtrarLibros(libros: Libro[], criterios: CriteriosFiltroLibros): Libro[] {
  const tokens = normalizarTexto(criterios.busqueda.trim())
    .split(/\s+/)
    .filter(Boolean);

  return libros.filter((libro) => {
    const coincideGenero =
      criterios.generos.length === 0 ||
      criterios.generos.includes(libro.genero?.descripcion ?? '');

    if (!coincideGenero) {
      return false;
    }

    const coincideFormato =
      criterios.formatos.length === 0 ||
      criterios.formatos.includes(libro.formato);

    if (!coincideFormato) {
      return false;
    }

    if (tokens.length === 0) {
      return true;
    }

    const textoBuscable = normalizarTexto(
      [
        libro.titulo ?? '',
        libro.autor?.nombre ?? '',
        libro.personajeFavorito ?? '',
        libro.citaDestacada ?? '',
        libro.resenia ?? '',
      ].join(' ')
    );

    return tokens.every((token) => textoBuscable.includes(token));
  });
}
