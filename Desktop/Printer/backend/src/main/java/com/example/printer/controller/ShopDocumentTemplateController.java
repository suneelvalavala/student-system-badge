package com.example.printer.controller;

import com.example.printer.model.ShopDocumentTemplate;
import com.example.printer.repository.ShopDocumentTemplateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/templates")
@CrossOrigin(origins = "*")
public class ShopDocumentTemplateController {

    @Autowired
    private ShopDocumentTemplateRepository templateRepository;

    @GetMapping
    public List<ShopDocumentTemplate> getAllTemplates() {
        return templateRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<ShopDocumentTemplate> createTemplate(@RequestBody ShopDocumentTemplate template) {
        if (template.getId() == null || template.getId().trim().isEmpty()) {
            template.setId(UUID.randomUUID().toString());
        }
        ShopDocumentTemplate saved = templateRepository.save(template);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTemplate(@PathVariable String id) {
        return templateRepository.findById(id)
                .map(template -> {
                    templateRepository.delete(template);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
