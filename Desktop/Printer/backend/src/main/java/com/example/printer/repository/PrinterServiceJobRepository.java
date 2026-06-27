package com.example.printer.repository;

import com.example.printer.model.PrinterServiceJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PrinterServiceJobRepository extends JpaRepository<PrinterServiceJob, String> {
}
