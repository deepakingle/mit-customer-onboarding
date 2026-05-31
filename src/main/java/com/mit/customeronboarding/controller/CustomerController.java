package com.mit.customeronboarding.controller;

import com.mit.customeronboarding.dto.CustomerRequestDto;
import com.mit.customeronboarding.dto.CustomerResponseDto;
import com.mit.customeronboarding.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST controller for customer CRUD operations.
 * Mapped to /api/v1/customers.
 *
 * Requirements: 2.2, 3.2, 4.2, 5.2, 9.3
 */
@RestController
@RequestMapping("/api/v1/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    /**
     * Retrieves all customer records.
     *
     * @return 200 OK with list of all customers
     */
    @GetMapping("/")
    public ResponseEntity<List<CustomerResponseDto>> getAllCustomers() {
        List<CustomerResponseDto> customers = customerService.getAllCustomers();
        return ResponseEntity.ok(customers);
    }

    /**
     * Creates a new customer record.
     *
     * @param dto validated request body containing customer data
     * @return 201 Created with the newly created customer
     */
    @PostMapping("/")
    public ResponseEntity<CustomerResponseDto> createCustomer(
            @Valid @RequestBody CustomerRequestDto dto) {
        CustomerResponseDto created = customerService.createCustomer(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Updates an existing customer record.
     *
     * @param id  the id of the customer to update
     * @param dto validated request body containing updated customer data
     * @return 200 OK with the updated customer
     */
    @PutMapping("/{id}")
    public ResponseEntity<CustomerResponseDto> updateCustomer(
            @PathVariable Long id,
            @Valid @RequestBody CustomerRequestDto dto) {
        CustomerResponseDto updated = customerService.updateCustomer(id, dto);
        return ResponseEntity.ok(updated);
    }

    /**
     * Deletes a customer record by id.
     *
     * @param id the id of the customer to delete
     * @return 204 No Content
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCustomer(@PathVariable Long id) {
        customerService.deleteCustomer(id);
        return ResponseEntity.noContent().build();
    }
}
