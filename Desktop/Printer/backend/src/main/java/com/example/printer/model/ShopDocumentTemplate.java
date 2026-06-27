package com.example.printer.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;

@Entity
@Table(name = "shop_document_templates")
public class ShopDocumentTemplate {

    @Id
    private String id;
    private String name;
    private String category; // Legal, Business, Education, Form, Resume
    private int pageCount;
    private String fileSize;
    
    @Lob
    private String simulatedContent;

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public int getPageCount() {
        return pageCount;
    }

    public void setPageCount(int pageCount) {
        this.pageCount = pageCount;
    }

    public String getFileSize() {
        return fileSize;
    }

    public void setFileSize(String fileSize) {
        this.fileSize = fileSize;
    }

    public String getSimulatedContent() {
        return simulatedContent;
    }

    public void setSimulatedContent(String simulatedContent) {
        this.simulatedContent = simulatedContent;
    }
}
