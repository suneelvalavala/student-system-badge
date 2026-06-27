package com.example.printer.repository;

import com.example.printer.model.ShopDocumentTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ShopDocumentTemplateRepository extends JpaRepository<ShopDocumentTemplate, String> {
}
