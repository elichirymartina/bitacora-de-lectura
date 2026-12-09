package com.bitacora.libros.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.bitacora.libros.entities.Libro;
import com.bitacora.libros.repository.AutorRepository;
import com.bitacora.libros.repository.GeneroRepository;
import com.bitacora.libros.repository.LibroRepository;

class LibroServiceImplTest {

    @Test
    void obtenerTodosLosLibrosOrdenaPorAnioDescendenteYTituloSinTildesNiMayusculas() {
        LibroRepository libroRepository = mock(LibroRepository.class);
        AutorRepository autorRepository = mock(AutorRepository.class);
        GeneroRepository generoRepository = mock(GeneroRepository.class);

        Libro l1 = crearLibro(1L, "zorro", LocalDate.of(2024, 1, 1));
        Libro l2 = crearLibro(2L, "Árbol", LocalDate.of(2026, 3, 15));
        Libro l3 = crearLibro(3L, "alborada", LocalDate.of(2026, 1, 1));
        Libro l4 = crearLibro(4L, "Éxito", LocalDate.of(2026, 12, 1));
        Libro l5 = crearLibro(5L, "Sin fecha", null);

        when(libroRepository.findAllOrdenadosPorAnioDescYTituloAsc())
                .thenReturn(List.of(l1, l2, l3, l4, l5));

        LibroServiceImpl service = new LibroServiceImpl(libroRepository, autorRepository, generoRepository);

        List<String> titulosOrdenados = service.obtenerTodosLosLibros().stream()
                .map(Libro::getTitulo)
                .toList();

        assertEquals(List.of("alborada", "Árbol", "Éxito", "zorro", "Sin fecha"), titulosOrdenados);
    }

    private static Libro crearLibro(Long id, String titulo, LocalDate anioLectura) {
        Libro libro = new Libro();
        libro.setIdLibro(id);
        libro.setTitulo(titulo);
        libro.setAnioLectura(anioLectura);
        return libro;
    }
}
