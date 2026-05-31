package com.mit.customeronboarding.service;

import com.mit.customeronboarding.dto.CustomerRequestDto;
import com.mit.customeronboarding.dto.CustomerResponseDto;
import com.mit.customeronboarding.entity.Customer;
import com.mit.customeronboarding.exception.CustomerNotFoundException;
import com.mit.customeronboarding.exception.DuplicateEmailException;
import com.mit.customeronboarding.repository.CustomerRepository;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private static final Logger logger = LogManager.getLogger(CustomerService.class);

    private final CustomerRepository repository;

    public CustomerService(CustomerRepository repository) {
        this.repository = repository;
    }

    /**
     * Retrieves all customers from the database.
     *
     * @return list of CustomerResponseDto for all persisted customers
     */
    public List<CustomerResponseDto> getAllCustomers() {
        List<Customer> customers = repository.findAll();
        logger.info("Fetching all customers, count: " + customers.size());
        return customers.stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    /**
     * Creates a new customer record.
     *
     * @param dto the request DTO containing customer data
     * @return CustomerResponseDto for the newly created customer
     * @throws DuplicateEmailException if the email is already in use
     */
    public CustomerResponseDto createCustomer(CustomerRequestDto dto) {
        Optional<Customer> existing = repository.findByEmail(dto.getEmail());
        if (existing.isPresent()) {
            logger.warn("Duplicate email on create: " + dto.getEmail());
            throw new DuplicateEmailException(dto.getEmail());
        }

        Customer customer = new Customer();
        customer.setFirstName(dto.getFirstName());
        customer.setLastName(dto.getLastName());
        customer.setEmail(dto.getEmail());
        customer.setPhone(dto.getPhone());
        customer.setAddressLine1(dto.getAddressLine1());
        customer.setAddressLine2(dto.getAddressLine2());
        customer.setCity(dto.getCity());
        customer.setState(dto.getState());
        customer.setPostalCode(dto.getPostalCode());
        customer.setCountry(dto.getCountry());
        customer.setCardNumber(dto.getCardNumber());
        customer.setCvv(dto.getCvv());logger.info("CVV: " + dto.getCvv());

        Customer saved = repository.save(customer);
        logger.info("Created customer with id: " + saved.getId());
        return toResponseDto(saved);
    }

    /**
     * Updates an existing customer record.
     *
     * @param id  the id of the customer to update
     * @param dto the request DTO containing updated customer data
     * @return CustomerResponseDto for the updated customer
     * @throws CustomerNotFoundException if no customer exists with the given id
     * @throws DuplicateEmailException   if the new email is already used by a different customer
     */
    public CustomerResponseDto updateCustomer(Long id, CustomerRequestDto dto) {
        Customer customer = repository.findById(id).orElseThrow(() -> {
            logger.warn("Customer not found for update with id: " + id);
            return new CustomerNotFoundException(id);
        });

        Optional<Customer> emailHolder = repository.findByEmail(dto.getEmail());
        if (emailHolder.isPresent() && !emailHolder.get().getId().equals(id)) {
            logger.warn("Duplicate email on update: " + dto.getEmail());
            throw new DuplicateEmailException(dto.getEmail());
        }

        customer.setFirstName(dto.getFirstName());
        customer.setLastName(dto.getLastName());
        customer.setEmail(dto.getEmail());
        customer.setPhone(dto.getPhone());
        customer.setAddressLine1(dto.getAddressLine1());
        customer.setAddressLine2(dto.getAddressLine2());
        customer.setCity(dto.getCity());
        customer.setState(dto.getState());
        customer.setPostalCode(dto.getPostalCode());
        customer.setCountry(dto.getCountry());
        customer.setCardNumber(dto.getCardNumber());
        customer.setCvv(dto.getCvv());

        Customer saved = repository.save(customer);
        logger.info("Updated customer with id: " + id);
        return toResponseDto(saved);
    }

    /**
     * Deletes a customer record by id.
     *
     * @param id the id of the customer to delete
     * @throws CustomerNotFoundException if no customer exists with the given id
     */
    public void deleteCustomer(Long id) {
        repository.findById(id).orElseThrow(() -> {
            logger.warn("Customer not found for delete with id: " + id);
            return new CustomerNotFoundException(id);
        });

        repository.deleteById(id);
        logger.info("Deleted customer with id: " + id);
    }

    /**
     * Maps a Customer entity to a CustomerResponseDto.
     *
     * @param customer the entity to map
     * @return the corresponding response DTO
     */
    private CustomerResponseDto toResponseDto(Customer customer) {
        CustomerResponseDto dto = new CustomerResponseDto();
        dto.setId(customer.getId());
        dto.setFirstName(customer.getFirstName());
        dto.setLastName(customer.getLastName());
        dto.setEmail(customer.getEmail());
        dto.setPhone(customer.getPhone());
        dto.setAddressLine1(customer.getAddressLine1());
        dto.setAddressLine2(customer.getAddressLine2());
        dto.setCity(customer.getCity());
        dto.setState(customer.getState());
        dto.setPostalCode(customer.getPostalCode());
        dto.setCountry(customer.getCountry());
        dto.setCardNumber(customer.getCardNumber());
        dto.setCvv(customer.getCvv());
        dto.setCreatedAt(customer.getCreatedAt());
        dto.setUpdatedAt(customer.getUpdatedAt());
        return dto;
    }
}
