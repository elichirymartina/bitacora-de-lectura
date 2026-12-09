package com.bitacora.libros.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.data.domain.Sort;

import com.bitacora.libros.entities.Autor;
import com.bitacora.libros.entities.Formato;
import com.bitacora.libros.entities.Genero;
import com.bitacora.libros.entities.Libro;
import com.bitacora.libros.repository.LibroRepository;
import com.bitacora.libros.service.LibroBackupService.BackupResult;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class LibroBackupServiceTest {

    @TempDir
    Path tempDir;

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Test
    void noGeneraBackupSiListaEstaVacia() throws Exception {
        LibroRepository repository = mock(LibroRepository.class);
        when(repository.findAll(any(Sort.class))).thenReturn(List.of());

        Path backupDir = tempDir.resolve("backups");
        LibroBackupService service = new LibroBackupService(repository, objectMapper, backupDir.toString(), 3);

        BackupResult result = service.generarBackup();

        assertFalse(result.created());
        assertFalse(result.error());
        assertEquals(0, result.totalLibros());
        assertFalse(Files.exists(backupDir));
    }

    @Test
    void generaBackupConTodosLosCamposYEvitaDuplicadosSiNoHayCambios() throws Exception {
        LibroRepository repository = mock(LibroRepository.class);
        Libro libro = crearLibro(1L, "El Aleph", "Jorge Luis Borges", "Cuento", LocalDate.of(2026, 5, 10));
        when(repository.findAll(any(Sort.class))).thenReturn(List.of(libro));

        Path backupDir = tempDir.resolve("backups");
        LibroBackupService service = new LibroBackupService(repository, objectMapper, backupDir.toString(), 3);

        BackupResult firstResult = service.generarBackup();
        assertTrue(firstResult.created());
        assertFalse(firstResult.error());
        assertEquals(1, firstResult.totalLibros());

        Path createdFile = Path.of(firstResult.filePath());
        assertTrue(Files.exists(createdFile));
        assertTrue(createdFile.getFileName().toString()
                .matches("libros_backup_\\d{4}-\\d{2}-\\d{2}_\\d{2}-\\d{2}-\\d{2}\\.json"));

        String content = Files.readString(createdFile, StandardCharsets.UTF_8);
        assertTrue(content.contains("\"titulo\" : \"El Aleph\"") || content.contains("\"titulo\": \"El Aleph\""));
        assertTrue(content.contains("2026-05-10"));
        assertTrue(content.contains("Jorge Luis Borges"));
        assertTrue(content.contains("Cuento"));
        assertTrue(content.contains("FISICO"));
        assertTrue(content.contains("\n"));

        BackupResult secondResult = service.generarBackup();
        assertFalse(secondResult.created());
        assertFalse(secondResult.error());

        try (Stream<Path> files = Files.list(backupDir)) {
            assertEquals(1, files.count());
        }
    }

    @Test
    void conservaUnicamenteLosUltimosTresBackups() throws Exception {
        Path backupDir = tempDir.resolve("backups");
        Files.createDirectories(backupDir);

        Path antiguo1 = Files.writeString(backupDir.resolve("libros_backup_2026-01-01_10-00-00.json"), "[]");
        Path antiguo2 = Files.writeString(backupDir.resolve("libros_backup_2026-01-02_10-00-00.json"), "[]");
        Path reciente = Files.writeString(backupDir.resolve("libros_backup_2026-01-03_10-00-00.json"), "[]");

        LibroRepository repository = mock(LibroRepository.class);
        Libro libro = crearLibro(2L, "Rayuela", "Julio Cortázar", "Novela", LocalDate.of(2026, 6, 1));
        when(repository.findAll(any(Sort.class))).thenReturn(List.of(libro));

        LibroBackupService service = new LibroBackupService(repository, objectMapper, backupDir.toString(), 3);
        BackupResult result = service.generarBackup();

        assertTrue(result.created());
        assertFalse(Files.exists(antiguo1));
        assertTrue(Files.exists(antiguo2));
        assertTrue(Files.exists(reciente));
        assertTrue(Files.exists(Path.of(result.filePath())));

        try (Stream<Path> files = Files.list(backupDir)) {
            assertEquals(3, files.count());
        }
    }

    private static Libro crearLibro(Long id, String titulo, String autorNombre, String generoDesc, LocalDate fecha) {
        Autor autor = new Autor(autorNombre);
        autor.setIdAutor(id);

        Genero genero = new Genero(generoDesc);
        genero.setIdGenero(id);

        Libro libro = new Libro();
        libro.setIdLibro(id);
        libro.setTitulo(titulo);
        libro.setAutor(autor);
        libro.setGenero(genero);
        libro.setAnioLectura(fecha);
        libro.setResenia("Excelente");
        libro.setCitaDestacada("Una cita");
        libro.setFormato(Formato.FISICO);
        libro.setPersonajeFavorito("Personaje");
        libro.setFinalizado(true);
        libro.setEstrellas(5);
        return libro;
    }
}
