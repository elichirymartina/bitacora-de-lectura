package com.bitacora.libros.web;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.bitacora.libros.dto.LibroDTO;
import com.bitacora.libros.entities.Libro;
import com.bitacora.libros.service.LibroBackupService;
import com.bitacora.libros.service.LibroBackupService.BackupResult;
import com.bitacora.libros.service.LibroService;

@RestController
@RequestMapping("/api/libros")
@CrossOrigin(origins = "http://localhost:5174")
public class LibroController {

    private final LibroService libroService;
    private final LibroBackupService libroBackupService;

    public LibroController(LibroService libroService, LibroBackupService libroBackupService) {
        this.libroService = libroService;
        this.libroBackupService = libroBackupService;
    }

    @PostMapping
    public ResponseEntity<Libro> crearLibro(@RequestBody LibroDTO libroDTO) {
        Libro nuevoLibro = libroService.guardarLibro(libroDTO);
        return new ResponseEntity<>(nuevoLibro, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<Libro>> listarLibros() {
        List<Libro> libros = libroService.obtenerTodosLosLibros();
        return ResponseEntity.ok(libros);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarLibro(@PathVariable Long id) {
        libroService.eliminarLibro(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<Libro> actualizarLibro(@PathVariable Long id, @RequestBody LibroDTO libroDTO) {
    Libro libroActualizado = libroService.actualizarLibro(id, libroDTO);
    return ResponseEntity.ok(libroActualizado);
    }

    @PostMapping("/backup")
    public ResponseEntity<BackupResult> generarBackupManual() {
        BackupResult resultado = libroBackupService.generarBackup();
        if (resultado.error()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(resultado);
        }
        return ResponseEntity.ok(resultado);
    }
}
