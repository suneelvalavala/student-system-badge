package com.example.printer.controller;

import com.example.printer.model.PrinterServiceJob;
import com.example.printer.repository.PrinterServiceJobRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Random;

@RestController
@RequestMapping("/api/services")
@CrossOrigin(origins = "*")
public class PrinterServiceController {

    @Autowired
    private PrinterServiceJobRepository serviceRepository;

    @GetMapping
    public List<PrinterServiceJob> getAllJobs() {
        return serviceRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<PrinterServiceJob> getJobById(@PathVariable String id) {
        return serviceRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<PrinterServiceJob> createJob(@RequestBody PrinterServiceJob job) {
        Random rand = new Random();
        String serviceId = "SRV-" + (100 + rand.nextInt(900));
        job.setId(serviceId);
        
        if (job.getStatus() == null || job.getStatus().trim().isEmpty()) {
            job.setStatus("received");
        }
        
        SimpleDateFormat dateFormat = new SimpleDateFormat("hh:mm a, dd MMM yyyy");
        job.setTimestamp(dateFormat.format(new Date()));
        
        PrinterServiceJob saved = serviceRepository.save(job);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PrinterServiceJob> updateJob(@PathVariable String id, @RequestBody PrinterServiceJob jobDetails) {
        return serviceRepository.findById(id)
                .map(existing -> {
                    existing.setCustomerName(jobDetails.getCustomerName());
                    existing.setCustomerPhone(jobDetails.getCustomerPhone());
                    existing.setPrinterModel(jobDetails.getPrinterModel());
                    existing.setIssueDescription(jobDetails.getIssueDescription());
                    existing.setStatus(jobDetails.getStatus());
                    existing.setEstimatedCost(jobDetails.getEstimatedCost());
                    existing.setNotes(jobDetails.getNotes());
                    
                    PrinterServiceJob saved = serviceRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<PrinterServiceJob> updateStatus(@PathVariable String id, @RequestBody Map<String, String> body) {
        String newStatus = body.get("status");
        if (newStatus == null) {
            return ResponseEntity.badRequest().build();
        }
        
        return serviceRepository.findById(id)
                .map(existing -> {
                    existing.setStatus(newStatus.toLowerCase());
                    PrinterServiceJob saved = serviceRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteJob(@PathVariable String id) {
        return serviceRepository.findById(id)
                .map(job -> {
                    serviceRepository.delete(job);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
