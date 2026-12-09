package com.bitacora.libros.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitacora.libros.entities.Autor;
import com.bitacora.libros.entities.Formato;
import com.bitacora.libros.entities.Genero;
import com.bitacora.libros.entities.Libro;
import com.bitacora.libros.repository.LibroRepository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Servicio encargado de generar respaldos automáticos y manuales en formato JSON
 * con rotación de archivos para todos los libros almacenados en la base de datos.
 */
@Service
public class LibroBackupService {

    private static final Logger log = LoggerFactory.getLogger(LibroBackupService.class);
    private static final DateTimeFormatter FILENAME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss");
    private static final String BACKUP_PREFIX = "libros_backup_";
    private static final String BACKUP_SUFFIX = ".json";

    private final LibroRepository libroRepository;
    private final ObjectMapper objectMapper;
    private final Path backupDirectory;
    private final int maxBackupFiles;

    public LibroBackupService(
            LibroRepository libroRepository,
            ObjectMapper objectMapper,
            @Value("${backup.libros.directory:./backups}") String backupDirectory,
            @Value("${backup.libros.max-files:3}") int maxBackupFiles) {
        this.libroRepository = libroRepository;
        this.objectMapper = objectMapper;
        this.backupDirectory = Path.of(backupDirectory);
        this.maxBackupFiles = maxBackupFiles;
    }

    /**
     * Ejecuta el respaldo automático según el intervalo configurado en application.properties.
     */
    @Scheduled(
            fixedRateString = "${backup.libros.fixed-rate:86400000}",
            initialDelayString = "${backup.libros.initial-delay:60000}")
    @Transactional(readOnly = true)
    public void ejecutarBackupProgramado() {
        generarBackup();
    }

    /**
     * Genera un backup JSON de todos los libros si existen registros y hubo cambios
     * respecto al último respaldo guardado, manteniendo únicamente los últimos archivos configurados.
     */
    @Transactional(readOnly = true)
    public synchronized BackupResult generarBackup() {
        try {
            List<Libro> libros = libroRepository.findAll(Sort.by(Sort.Direction.ASC, "idLibro"));
            if (libros.isEmpty()) {
                log.info("Backup de libros omitido: la base de datos no contiene registros.");
                return new BackupResult(false, false, "No se generó backup porque no hay libros registrados.", null, 0);
            }

            List<LibroBackupItem> snapshot = libros.stream()
                    .map(LibroBackupService::toBackupItem)
                    .toList();

            String jsonActual = objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(snapshot);

            Files.createDirectories(backupDirectory);
            List<Path> backupsExistentes = listarBackupsOrdenadosDesc(backupDirectory);

            if (!backupsExistentes.isEmpty()) {
                Path ultimoBackup = backupsExistentes.get(0);
                String contenidoAnterior = Files.readString(ultimoBackup, StandardCharsets.UTF_8);
                if (jsonActual.equals(contenidoAnterior)) {
                    String rutaExistente = ultimoBackup.toAbsolutePath().normalize().toString();
                    log.info("Backup de libros omitido: no hay cambios respecto al último respaldo ({}).",
                            ultimoBackup.getFileName());
                    return new BackupResult(false, false,
                            "No se generó un nuevo archivo porque no hubo cambios respecto al último backup.",
                            rutaExistente, libros.size());
                }
            }

            String nombreArchivo = BACKUP_PREFIX + LocalDateTime.now().format(FILENAME_FORMATTER) + BACKUP_SUFFIX;
            Path nuevoArchivo = backupDirectory.resolve(nombreArchivo);
            Files.writeString(nuevoArchivo, jsonActual, StandardCharsets.UTF_8);

            String rutaAbsoluta = nuevoArchivo.toAbsolutePath().normalize().toString();
            log.info("Backup de libros generado correctamente en {} ({} registros).", rutaAbsoluta, libros.size());

            rotarBackupsAntiguos(backupDirectory);

            return new BackupResult(true, false, "Backup generado correctamente.", rutaAbsoluta, libros.size());
        } catch (JacksonException e) {
            log.error("Error al serializar los libros a JSON durante el backup.", e);
            return new BackupResult(false, true, "Error al serializar los libros a JSON: " + e.getMessage(), null, 0);
        } catch (IOException e) {
            log.error("Error de entrada/salida al gestionar los archivos de backup en {}.",
                    backupDirectory.toAbsolutePath().normalize(), e);
            return new BackupResult(false, true, "Error al guardar o rotar el archivo de backup: " + e.getMessage(),
                    null, 0);
        } catch (RuntimeException e) {
            log.error("Error inesperado al generar el backup de libros.", e);
            return new BackupResult(false, true, "Error inesperado al generar el backup: " + e.getMessage(), null, 0);
        }
    }

    private List<Path> listarBackupsOrdenadosDesc(Path directorio) throws IOException {
        if (!Files.exists(directorio)) {
            return List.of();
        }
        try (Stream<Path> stream = Files.list(directorio)) {
            return stream
                    .filter(Files::isRegularFile)
                    .filter(LibroBackupService::esArchivoDeBackup)
                    .sorted(Comparator.comparing((Path p) -> p.getFileName().toString()).reversed())
                    .toList();
        }
    }

    private void rotarBackupsAntiguos(Path directorio) throws IOException {
        List<Path> backups = listarBackupsOrdenadosDesc(directorio);
        for (int i = maxBackupFiles; i < backups.size(); i++) {
            Path archivoAntiguo = backups.get(i);
            if (Files.deleteIfExists(archivoAntiguo)) {
                log.info("Backup antiguo eliminado por rotación (límite {}): {}",
                        maxBackupFiles, archivoAntiguo.getFileName());
            }
        }
    }

    private static boolean esArchivoDeBackup(Path path) {
        String nombre = path.getFileName().toString();
        return nombre.startsWith(BACKUP_PREFIX) && nombre.endsWith(BACKUP_SUFFIX);
    }

    private static LibroBackupItem toBackupItem(Libro libro) {
        Autor autor = libro.getAutor();
        Genero genero = libro.getGenero();
        return new LibroBackupItem(
                libro.getIdLibro(),
                libro.getTitulo(),
                autor != null ? new AutorBackupItem(autor.getIdAutor(), autor.getNombre()) : null,
                genero != null ? new GeneroBackupItem(genero.getIdGenero(), genero.getDescripcion()) : null,
                libro.getAnioLectura(),
                libro.getResenia(),
                libro.getCitaDestacada(),
                libro.getFormato(),
                libro.getPersonajeFavorito(),
                libro.isFinalizado(),
                libro.getEstrellas());
    }

    public record BackupResult(
            boolean created,
            boolean error,
            String message,
            String filePath,
            int totalLibros) {
    }

    public record AutorBackupItem(Long idAutor, String nombre) {
    }

    public record GeneroBackupItem(Long idGenero, String descripcion) {
    }

    public record LibroBackupItem(
            Long idLibro,
            String titulo,
            AutorBackupItem autor,
            GeneroBackupItem genero,
            LocalDate anioLectura,
            String resenia,
            String citaDestacada,
            Formato formato,
            String personajeFavorito,
            boolean finalizado,
            Integer estrellas) {
    }
}
