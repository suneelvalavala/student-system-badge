package com.example.printer.controller;

import com.example.printer.model.ShopSettings;
import com.example.printer.repository.ShopSettingsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shop")
@CrossOrigin(origins = "*")
public class ShopController {

    @Autowired
    private ShopSettingsRepository settingsRepository;

    @GetMapping
    public ResponseEntity<ShopSettings> getSettings() {
        return settingsRepository.findById("suneel-xerox")
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping
    public ResponseEntity<ShopSettings> updateSettings(@RequestBody ShopSettings newSettings) {
        return settingsRepository.findById("suneel-xerox")
                .map(existing -> {
                    existing.setName(newSettings.getName());
                    existing.setAddress(newSettings.getAddress());
                    existing.setPriceBw(newSettings.getPriceBw());
                    existing.setPriceColor(newSettings.getPriceColor());
                    existing.setDiscountDuplex(newSettings.getDiscountDuplex());
                    existing.setMinOrder(newSettings.getMinOrder());
                    existing.setOpen(newSettings.isOpen());
                    
                    ShopSettings saved = settingsRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
