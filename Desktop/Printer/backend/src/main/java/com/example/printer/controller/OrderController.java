package com.example.printer.controller;

import com.example.printer.model.PrintOrder;
import com.example.printer.model.ShopSettings;
import com.example.printer.repository.PrintOrderRepository;
import com.example.printer.repository.ShopSettingsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.DecimalFormat;
import java.text.SimpleDateFormat;
import java.util.*;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    @Autowired
    private PrintOrderRepository orderRepository;

    @Autowired
    private ShopSettingsRepository settingsRepository;

    private final Path fileStorageLocation;

    public OrderController() {
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (IOException e) {
            throw new RuntimeException("Could not create directory for uploaded files", e);
        }
    }

    @GetMapping
    public List<PrintOrder> getAllOrders() {
        return orderRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<PrintOrder> getOrderById(@PathVariable String id) {
        return orderRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createOrder(
            @RequestParam("file") MultipartFile file,
            @RequestParam("customerName") String customerName,
            @RequestParam("copies") int copies,
            @RequestParam("printColor") String printColor,
            @RequestParam("isDuplex") boolean isDuplex,
            @RequestParam("pagesText") String pagesText,
            @RequestParam("paymentMethod") String paymentMethod) {

        try {
            // Retrieve active rates for calculation
            ShopSettings settings = settingsRepository.findById("suneel-xerox")
                    .orElseThrow(() -> new RuntimeException("Shop settings not found"));

            // Calculate mock page count from file size or set default
            int pageCount = 1;
            String contentType = file.getContentType();
            if (contentType != null && contentType.equalsIgnoreCase("application/pdf")) {
                pageCount = Math.max(1, (int) (file.getSize() / (1024 * 100))); // ~100KB per page
                if (pageCount > 50) pageCount = 15;
            }

            // Estimate pages chosen from pagesText
            int selectedPagesCount = parsePageRange(pagesText, pageCount);

            // Cost calculation logic
            double baseRate = printColor.equalsIgnoreCase("color") ? settings.getPriceColor() : settings.getPriceBw();
            double duplexDiscount = isDuplex ? settings.getDiscountDuplex() : 0.0;
            double calculatedCost = Math.max(0, (baseRate - duplexDiscount) * selectedPagesCount) * copies;
            
            // Apply minimum order constraint
            if (calculatedCost < settings.getMinOrder() && calculatedCost > 0) {
                calculatedCost = settings.getMinOrder();
            }

            // Save file physically
            String originalFileName = file.getOriginalFilename();
            String fileExtension = "";
            if (originalFileName != null && originalFileName.contains(".")) {
                fileExtension = originalFileName.substring(originalFileName.lastIndexOf("."));
            }
            
            String uniqueFileName = UUID.randomUUID().toString() + fileExtension;
            Path targetLocation = this.fileStorageLocation.resolve(uniqueFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            // Format file size
            String fileSizeStr = formatBytes(file.getSize());

            // Build order object
            String orderLetters = "ABCDEFGHJKLMNOPQRSTUVWXYZ";
            Random rand = new Random();
            String orderId = String.valueOf(orderLetters.charAt(rand.nextInt(orderLetters.length()))) + "-" + (100 + rand.nextInt(900));

            PrintOrder order = new PrintOrder();
            order.setId(orderId);
            order.setCustomerName(customerName);
            order.setFileName(originalFileName);
            order.setFileSize(fileSizeStr);
            order.setFileType(file.getContentType());
            order.setFilePath(uniqueFileName);
            order.setPageCount(pageCount);
            order.setPagesText(pagesText);
            order.setCopies(copies);
            order.setPrintColor(printColor);
            order.setDuplex(isDuplex);
            order.setTotalCost(calculatedCost);
            order.setStatus("submitted");
            order.setPaymentMethod(paymentMethod);
            
            SimpleDateFormat dateFormat = new SimpleDateFormat("hh:mm a");
            order.setTimestamp(dateFormat.format(new Date()));

            order.setSimulatedContent("DOCUMENT PREVIEW DATA\n" +
                    "File Name: " + originalFileName + "\n" +
                    "File Type: " + file.getContentType() + "\n" +
                    "Calculated cost: " + calculatedCost + "\n" +
                    "Page Count: " + pageCount);

            PrintOrder savedOrder = orderRepository.save(order);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedOrder);

        } catch (IOException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Could not store file: " + ex.getMessage());
        }
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<PrintOrder> updateOrderStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        
        String newStatus = body.get("status");
        if (newStatus == null) {
            return ResponseEntity.badRequest().build();
        }

        return orderRepository.findById(id)
                .map(order -> {
                    order.setStatus(newStatus.toLowerCase());
                    PrintOrder saved = orderRepository.save(order);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> getOrderFile(@PathVariable String id) {
        PrintOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        try {
            Path filePath = this.fileStorageLocation.resolve(order.getFilePath()).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists()) {
                String contentType = order.getFileType();
                if (contentType == null) {
                    contentType = "application/octet-stream";
                }

                return ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(contentType))
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + order.getFileName() + "\"")
                        .body(resource);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (MalformedURLException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // Helper functions
    private int parsePageRange(String rangeStr, int totalPages) {
        if (rangeStr == null || rangeStr.trim().isEmpty() || rangeStr.equalsIgnoreCase("all")) {
            return totalPages;
        }

        try {
            int pagesCount = 0;
            String[] parts = rangeStr.split(",");
            for (String part : parts) {
                part = part.trim();
                if (part.contains("-")) {
                    String[] limits = part.split("-");
                    int start = Integer.parseInt(limits[0].trim());
                    int end = Integer.parseInt(limits[1].trim());
                    if (start <= end) {
                        pagesCount += (Math.min(end, totalPages) - Math.max(1, start) + 1);
                    }
                } else {
                    int page = Integer.parseInt(part.trim());
                    if (page >= 1 && page <= totalPages) {
                        pagesCount += 1;
                    }
                }
            }
            return pagesCount > 0 ? pagesCount : totalPages;
        } catch (Exception e) {
            return totalPages;
        }
    }

    private String formatBytes(long bytes) {
        if (bytes <= 0) return "0 Bytes";
        final String[] units = new String[] { "Bytes", "KB", "MB", "GB" };
        int digitGroups = (int) (Math.log10(bytes)/Math.log10(1024));
        return new DecimalFormat("#,##0.#").format(bytes/Math.pow(1024, digitGroups)) + " " + units[digitGroups];
    }
}
