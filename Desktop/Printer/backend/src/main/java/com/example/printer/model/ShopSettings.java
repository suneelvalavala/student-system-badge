package com.example.printer.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "shop_settings")
public class ShopSettings {

    @Id
    private String id;
    private String name;
    private String address;
    private double priceBw;
    private double priceColor;
    private double discountDuplex;
    private double minOrder;
    private boolean isOpen;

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

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public double getPriceBw() {
        return priceBw;
    }

    public void setPriceBw(double priceBw) {
        this.priceBw = priceBw;
    }

    public double getPriceColor() {
        return priceColor;
    }

    public void setPriceColor(double priceColor) {
        this.priceColor = priceColor;
    }

    public double getDiscountDuplex() {
        return discountDuplex;
    }

    public void setDiscountDuplex(double discountDuplex) {
        this.discountDuplex = discountDuplex;
    }

    public double getMinOrder() {
        return minOrder;
    }

    public void setMinOrder(double minOrder) {
        this.minOrder = minOrder;
    }

    public boolean isOpen() {
        return isOpen;
    }

    public void setOpen(boolean open) {
        isOpen = open;
    }
}
