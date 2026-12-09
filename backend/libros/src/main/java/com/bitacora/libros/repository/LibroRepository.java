package com.bitacora.libros.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.bitacora.libros.entities.Libro;

@Repository
public interface LibroRepository extends JpaRepository<Libro, Long> {
    
    List<Libro> findAllByOrderByTituloAsc();

    @Query("""
            SELECT l FROM Libro l
            LEFT JOIN FETCH l.autor
            LEFT JOIN FETCH l.genero
            ORDER BY YEAR(l.anioLectura) DESC NULLS LAST, LOWER(l.titulo) ASC
            """)
    List<Libro> findAllOrdenadosPorAnioDescYTituloAsc();

}
