package com.example.printer;

import com.example.printer.model.ShopSettings;
import com.example.printer.model.ShopDocumentTemplate;
import com.example.printer.model.PrinterServiceJob;
import com.example.printer.repository.ShopSettingsRepository;
import com.example.printer.repository.ShopDocumentTemplateRepository;
import com.example.printer.repository.PrinterServiceJobRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class PrinterApplication {

    public static void main(String[] args) {
        SpringApplication.run(PrinterApplication.class, args);
    }

    @Bean
    public CommandLineRunner initData(
            ShopSettingsRepository settingsRepository,
            ShopDocumentTemplateRepository templateRepository,
            PrinterServiceJobRepository serviceRepository) {
        return args -> {
            // Seed a default shop settings record if none exists
            if (settingsRepository.count() == 0) {
                ShopSettings settings = new ShopSettings();
                settings.setId("suneel-xerox");
                settings.setName("Suneel Xerox");
                settings.setAddress("Sector 4, Main Road, Counter A");
                settings.setPriceBw(2.00);
                settings.setPriceColor(10.00);
                settings.setDiscountDuplex(0.50);
                settings.setMinOrder(5.00);
                settings.setOpen(true);
                
                settingsRepository.save(settings);
                System.out.println("Default shop settings seeded in MySQL database!");
            }

            // Seed shop document templates if none exist
            if (templateRepository.count() == 0) {
                ShopDocumentTemplate t1 = new ShopDocumentTemplate();
                t1.setId("template-rental");
                t1.setName("Standard Rental Agreement");
                t1.setCategory("Legal");
                t1.setPageCount(3);
                t1.setFileSize("120 KB");
                t1.setSimulatedContent("STANDARD LEASE AGREEMENT\nThis Lease Agreement is entered into on this day between the Landlord and the Tenant. Under the terms of this lease, the Tenant agrees to lease the residential premises located at Sector 4 for a monthly rent of Rs. 15,000. Under no circumstances shall sub-letting be permitted...");
                templateRepository.save(t1);

                ShopDocumentTemplate t2 = new ShopDocumentTemplate();
                t2.setId("template-resume");
                t2.setName("Professional Resume Template");
                t2.setCategory("Resume");
                t2.setPageCount(1);
                t2.setFileSize("45 KB");
                t2.setSimulatedContent("JOHN DOE - RESUME & PORTFOLIO\nEmail: johndoe@gmail.com | Phone: +91 9988776655\nObjective: Motivated engineering professional seeking opportunities in backend architecture.\nEducation: B.Tech Computer Science (2020)\nExperience:\n- Senior Backend Developer (2022-Present)\n- Project Engineer (2020-2022)");
                templateRepository.save(t2);

                ShopDocumentTemplate t3 = new ShopDocumentTemplate();
                t3.setId("template-aadhaar");
                t3.setName("Aadhaar Correction Form");
                t3.setCategory("Form");
                t3.setPageCount(2);
                t3.setFileSize("85 KB");
                t3.setSimulatedContent("UNIQUE IDENTIFICATION AUTHORITY OF INDIA\nApplication Form for Aadhaar Card Update, Correction & Enrolment.\nInstructions:\n1. Please fill in Block Letters only using black/blue ink.\n2. Write your 12-digit Aadhaar number clearly.\n3. Supporting documents are required for Name, Address, and DOB updates.");
                templateRepository.save(t3);

                ShopDocumentTemplate t4 = new ShopDocumentTemplate();
                t4.setId("template-project");
                t4.setName("Project Report Cover Page");
                t4.setCategory("Education");
                t4.setPageCount(1);
                t4.setFileSize("30 KB");
                t4.setSimulatedContent("DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING\nPROJECT TITLE: Decoupled Cloud Printing & Service Architecture\nSubmitted in partial fulfillment of requirements for degree.\nSubmitted by: Suneel (Reg. No. 4801)\nGuided by: Dr. APJ Abdul Kalam Research Lab");
                templateRepository.save(t4);

                System.out.println("Default document templates seeded in MySQL database!");
            }

            // Seed printer service repair jobs if none exist
            if (serviceRepository.count() == 0) {
                PrinterServiceJob s1 = new PrinterServiceJob();
                s1.setId("SRV-101");
                s1.setCustomerName("Ramesh Kumar");
                s1.setCustomerPhone("9876543210");
                s1.setPrinterModel("HP Ink Tank 315");
                s1.setIssueDescription("Paper jam and print head alignment issue. Black ink not printing properly.");
                s1.setStatus("repairing");
                s1.setEstimatedCost(450.00);
                s1.setNotes("Cleaned print head nozzle. Ordered new paper rollers from local vendor.");
                s1.setTimestamp("10:30 AM, 26 Jun 2026");
                serviceRepository.save(s1);

                PrinterServiceJob s2 = new PrinterServiceJob();
                s2.setId("SRV-102");
                s2.setCustomerName("Anita Sharma");
                s2.setCustomerPhone("8765432109");
                s2.setPrinterModel("Epson L3150 Wi-Fi");
                s2.setIssueDescription("Wi-Fi connection failing, printing blank pages.");
                s2.setStatus("received");
                s2.setEstimatedCost(300.00);
                s2.setNotes("Awaiting motherboard diagnostic. Need to run diagnostic on wireless network card.");
                s2.setTimestamp("02:15 PM, 27 Jun 2026");
                serviceRepository.save(s2);

                PrinterServiceJob s3 = new PrinterServiceJob();
                s3.setId("SRV-103");
                s3.setCustomerName("Vijay Singh");
                s3.setCustomerPhone("7654321098");
                s3.setPrinterModel("Canon Pixma G3010");
                s3.setIssueDescription("Ink leak from cartridge side.");
                s3.setStatus("ready");
                s3.setEstimatedCost(600.00);
                s3.setNotes("Replaced leaking cartridges and did ink flushing. Tested and working.");
                s3.setTimestamp("05:00 PM, 25 Jun 2026");
                serviceRepository.save(s3);

                PrinterServiceJob s4 = new PrinterServiceJob();
                s4.setId("SRV-104");
                s4.setCustomerName("Suresh Patel");
                s4.setCustomerPhone("6543210987");
                s4.setPrinterModel("Brother HL-L2321D Laser");
                s4.setIssueDescription("Toner replacement and roller cleaning.");
                s4.setStatus("delivered");
                s4.setEstimatedCost(850.00);
                s4.setNotes("Replaced toner cartridge, cleaned feed rollers. Tested 50 pages test print, result OK.");
                s4.setTimestamp("04:10 PM, 24 Jun 2026");
                serviceRepository.save(s4);

                System.out.println("Default printer service jobs seeded in MySQL database!");
            }
        };
    }
}
