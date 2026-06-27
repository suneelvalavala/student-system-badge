package com.example.printer.repository;

import com.example.printer.model.PrintOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PrintOrderRepository extends JpaRepository<PrintOrder, String> {
}
