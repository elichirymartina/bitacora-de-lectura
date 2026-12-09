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
