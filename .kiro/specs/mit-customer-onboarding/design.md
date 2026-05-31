# Design Document

## MIT Customer Onboarding

---

## Overview

MIT Customer Onboarding is a full-stack single-page web application (SPA) that allows staff to manage customer records through a clean, browser-based interface. The application supports full CRUD operations on customer data including personal information and payment card details.

**Technology Stack:**
- **Backend:** Spring Boot (JDK 21), Apache Log4j2, Spring Data JPA, Hibernate Validator
- **Frontend:** React JS (built as static resources, served by the Spring Boot backend)
- **Database:** MySQL (local), schema `mit_customer_onboarding`, table `customers`
- **API Base Path:** `/api/v1/customers`
- **Application URL:** `http://localhost:8080`

The frontend is compiled into static assets (HTML, CSS, JS) and placed in the Spring Boot `resources/static` directory so that both the API and the UI are served from the same origin on port 8080, eliminating any CORS concerns.

---

## Architecture

The application follows a classic three-tier architecture:

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│   ┌─────────────────────────────────────────────────────┐   │
│   │          React SPA (served from /static)            │   │
│   │   Customer_List View  │  Customer_Form View         │   │
│   └──────────────────────────┬──────────────────────────┘   │
│                              │ HTTP/JSON (fetch API)         │
└──────────────────────────────┼──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                  Spring Boot Backend (port 8080)             │
│                                                             │
│  ┌──────────────────┐   ┌──────────────────┐               │
│  │  CustomerController│  │  GlobalException  │               │
│  │  /api/v1/customers│  │  Handler          │               │
│  └────────┬─────────┘   └──────────────────┘               │
│           │                                                  │
│  ┌────────▼─────────┐                                       │
│  │  CustomerService  │  ← Business logic, validation        │
│  └────────┬─────────┘                                       │
│           │                                                  │
│  ┌────────▼─────────┐                                       │
│  │ CustomerRepository│  ← Spring Data JPA                   │
│  └────────┬─────────┘                                       │
│           │                                                  │
│  ┌────────▼─────────┐                                       │
│  │   Log4j2 Logger  │  ← Structured logging                 │
│  └──────────────────┘                                       │
└──────────────────────────────┬──────────────────────────────┘
                               │ JDBC
┌──────────────────────────────▼──────────────────────────────┐
│              MySQL Database (localhost)                      │
│         Schema: mit_customer_onboarding                     │
│         Table:  customers                                   │
└─────────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**

1. **Monorepo / single deployable unit:** The React app is built and copied into `src/main/resources/static` so the Spring Boot JAR serves both the API and the frontend. This avoids CORS configuration and simplifies deployment.
2. **Spring Data JPA:** Reduces boilerplate for database access; Hibernate handles DDL validation against the existing schema.
3. **Bean Validation (JSR-380):** Validation annotations on the request DTO are enforced by Spring MVC before the service layer is reached, keeping the service clean.
4. **Global Exception Handler (`@ControllerAdvice`):** Centralises HTTP error response mapping so controllers stay thin.
5. **Log4j2:** Configured via `log4j2.xml` to write to both console and a rolling file appender at `logs/application.log`.

---

## Components and Interfaces

### Backend Components

#### 1. `CustomerController`
REST controller mapped to `/api/v1/customers`.

| Method | Path | Description | Success Status |
|--------|------|-------------|----------------|
| `GET` | `/api/v1/customers` | List all customers | 200 |
| `POST` | `/api/v1/customers` | Create a new customer | 201 |
| `PUT` | `/api/v1/customers/{id}` | Update an existing customer | 200 |
| `DELETE` | `/api/v1/customers/{id}` | Delete a customer | 204 |

#### 2. `CustomerService`
Contains business logic:
- Delegates persistence to `CustomerRepository`
- Checks for duplicate email on create/update
- Logs INFO messages on successful operations
- Logs WARN messages on validation failures
- Logs ERROR messages on unhandled exceptions

#### 3. `CustomerRepository`
Extends `JpaRepository<Customer, Long>`. Provides:
- `findAll()` — list all customers
- `findById(Long id)` — find by primary key
- `findByEmail(String email)` — check email uniqueness
- `save(Customer)` — insert or update
- `deleteById(Long id)` — delete by primary key

#### 4. `Customer` (JPA Entity)
Maps to the `customers` table. See Data Models section.

#### 5. `CustomerRequestDto`
Inbound DTO carrying Bean Validation annotations. Decouples the API contract from the JPA entity.

#### 6. `CustomerResponseDto`
Outbound DTO returned in API responses. Mirrors all entity fields.

#### 7. `GlobalExceptionHandler` (`@ControllerAdvice`)
Handles:
- `MethodArgumentNotValidException` → 400 with field-level error messages
- `CustomerNotFoundException` → 404
- `DuplicateEmailException` → 409
- `DataAccessException` (DB unavailable) → 503
- Generic `Exception` → 500 with stack trace logged at ERROR

#### 8. `RequestLoggingFilter`
A `OncePerRequestFilter` that logs every incoming HTTP request (method + URI) at INFO level.

#### 9. Log4j2 Configuration (`log4j2.xml`)
- **ConsoleAppender:** Logs to stdout
- **RollingFileAppender:** Logs to `logs/application.log` with daily/size-based rolling

### Frontend Components

#### 1. `App` (root component)
Manages the current view state (`list` | `add` | `edit`) and the selected customer for editing. Renders either `CustomerList` or `CustomerForm` based on state — no router library needed for this two-view SPA.

#### 2. `CustomerList`
- Fetches all customers from `GET /api/v1/customers` on mount
- Renders a table with columns: `id`, `first_name`, `last_name`, `email`, `phone`, `city`, `country`, Edit button, Delete button
- Shows "No customers found" when the list is empty
- Delete button triggers a `window.confirm` prompt; on confirmation calls `DELETE /api/v1/customers/{id}`
- "Add Customer" button transitions to the form in add mode

#### 3. `CustomerForm`
- Operates in two modes: **add** (blank form) and **edit** (pre-populated)
- Controlled form with local state for all fields
- On submit: calls `POST` (add) or `PUT` (edit) and returns to list on success
- Displays field-level validation errors returned by the API adjacent to each input
- "Cancel / Back" button returns to the list without saving

#### 4. `Notification` (toast/banner)
- Displays success messages (green) and error messages (red)
- Auto-dismisses after a few seconds

#### 5. `apiService.js`
Thin wrapper around the browser `fetch` API. Centralises base URL (`/api/v1/customers`) and JSON serialisation/deserialisation.

---

## Data Models

### Database Schema

```sql
CREATE SCHEMA IF NOT EXISTS mit_customer_onboarding;

USE mit_customer_onboarding;

CREATE TABLE IF NOT EXISTS customers (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    first_name     VARCHAR(100) NOT NULL,
    last_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(255) NOT NULL UNIQUE,
    phone          VARCHAR(20)  NOT NULL,
    address_line1  VARCHAR(255) NOT NULL,
    address_line2  VARCHAR(255),
    city           VARCHAR(100) NOT NULL,
    state          VARCHAR(100) NOT NULL,
    postal_code    VARCHAR(20)  NOT NULL,
    country        VARCHAR(100) NOT NULL,
    card_number    VARCHAR(19)  NOT NULL,
    cvv            CHAR(3)      NOT NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);
```

### JPA Entity — `Customer`

```java
@Entity
@Table(name = "customers", schema = "mit_customer_onboarding")
public class Customer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "first_name",    nullable = false, length = 100)
    private String firstName;

    @Column(name = "last_name",     nullable = false, length = 100)
    private String lastName;

    @Column(name = "email",         nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "phone",         nullable = false, length = 20)
    private String phone;

    @Column(name = "address_line1", nullable = false, length = 255)
    private String addressLine1;

    @Column(name = "address_line2", length = 255)
    private String addressLine2;

    @Column(name = "city",          nullable = false, length = 100)
    private String city;

    @Column(name = "state",         nullable = false, length = 100)
    private String state;

    @Column(name = "postal_code",   nullable = false, length = 20)
    private String postalCode;

    @Column(name = "country",       nullable = false, length = 100)
    private String country;

    @Column(name = "card_number",   nullable = false, length = 19)
    private String cardNumber;

    @Column(name = "cvv",           nullable = false, length = 3)
    private String cvv;

    @Column(name = "created_at",    nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at",    nullable = false)
    private LocalDateTime updatedAt;

    // getters / setters omitted for brevity
}
```

### Request DTO — `CustomerRequestDto`

```java
public class CustomerRequestDto {
    @NotBlank private String firstName;
    @NotBlank private String lastName;
    @NotBlank @Email private String email;
    @NotBlank private String phone;
    @NotBlank private String addressLine1;
    private String addressLine2;          // optional
    @NotBlank private String city;
    @NotBlank private String state;
    @NotBlank private String postalCode;
    @NotBlank private String country;
    @NotBlank @Pattern(regexp = "\\d{13,19}") private String cardNumber;
    @NotBlank @Pattern(regexp = "\\d{3}")     private String cvv;
}
```

### Response DTO — `CustomerResponseDto`

Mirrors all entity fields (including `id`, `createdAt`, `updatedAt`). Returned by all successful API responses.

### API Error Response — `ApiErrorResponse`

```json
{
  "timestamp": "2024-01-15T10:30:00",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "fieldErrors": {
    "email": "must be a well-formed email address",
    "cvv": "must match \"\\d{3}\""
  }
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid customer creation persists and returns the record

*For any* valid `CustomerRequestDto` (all required fields populated, valid email format, card number 13–19 digits, CVV exactly 3 digits), submitting a POST request SHALL result in the record being persisted to the database and the response body containing the same field values with HTTP status 201.

**Validates: Requirements 2.2**

### Property 2: Missing required fields are rejected

*For any* `CustomerRequestDto` where one or more required fields are blank or null, the backend SHALL return HTTP status 400 with a descriptive error message identifying the offending field(s), and no record SHALL be persisted.

**Validates: Requirements 2.3, 4.4**

### Property 3: Duplicate email is rejected

*For any* two create or update requests that share the same email address, the second request SHALL be rejected with HTTP status 409, and the database SHALL contain exactly one record for that email.

**Validates: Requirements 2.4, 4.5**

### Property 4: Invalid card number length is rejected

*For any* `CustomerRequestDto` where `card_number` has fewer than 13 or more than 19 digits, the backend SHALL return HTTP status 400, and no record SHALL be persisted.

**Validates: Requirements 2.6**

### Property 5: Invalid CVV is rejected

*For any* `CustomerRequestDto` where `cvv` is not exactly 3 digits, the backend SHALL return HTTP status 400, and no record SHALL be persisted.

**Validates: Requirements 2.7**

### Property 6: Update round-trip preserves data

*For any* existing customer record and any valid updated field values, submitting a PUT request SHALL result in the database record reflecting the new values, and the response body SHALL contain those same updated values with HTTP status 200.

**Validates: Requirements 4.2**

### Property 7: Non-existent customer operations return 404

*For any* customer `id` that does not exist in the database, both PUT and DELETE requests SHALL return HTTP status 404, and the database state SHALL remain unchanged.

**Validates: Requirements 4.3, 5.4**

### Property 8: Successful deletion removes the record

*For any* existing customer `id`, a confirmed DELETE request SHALL result in the record being absent from the database and the response returning HTTP status 204.

**Validates: Requirements 5.2**

### Property 9: List returns all persisted records

*For any* set of customer records persisted in the database, a GET request to `/api/v1/customers` SHALL return an array containing exactly those records with HTTP status 200.

**Validates: Requirements 3.2, 3.4**

---

## Error Handling

### Backend Error Handling Strategy

| Scenario | HTTP Status | Log Level | Notes |
|----------|-------------|-----------|-------|
| Validation failure (missing/invalid fields) | 400 | WARN | Field name + invalid value logged |
| Invalid email format | 400 | WARN | |
| Invalid card number (not 13–19 digits) | 400 | WARN | |
| Invalid CVV (not 3 digits) | 400 | WARN | |
| Customer not found (GET/PUT/DELETE by id) | 404 | WARN | |
| Duplicate email on create or update | 409 | WARN | |
| Database unavailable | 503 | ERROR | Full exception details logged |
| Unhandled exception | 500 | ERROR | Full stack trace logged |

All error responses use the `ApiErrorResponse` structure defined in the Data Models section.

### Frontend Error Handling Strategy

- All API calls are wrapped in `try/catch` blocks.
- HTTP 4xx responses surface field-level errors adjacent to the relevant form inputs (for 400) or as a top-level error notification (for 409, 404).
- HTTP 5xx responses display a generic error notification ("Service unavailable, please try again later").
- Network errors (fetch failure) display a connection error notification.

---

## Testing Strategy

> **Note:** Per project requirements, no automated test cases are to be written for this feature. The testing strategy below describes the approach that *would* be used if tests were required, for documentation purposes.

### Unit Testing (Backend)

- **`CustomerService`:** Test each business rule in isolation using Mockito to mock `CustomerRepository`. Cover happy paths and all error conditions (not found, duplicate email, DB exception).
- **`GlobalExceptionHandler`:** Verify each exception type maps to the correct HTTP status and response body.
- **`CustomerController`:** Use `MockMvc` to verify request/response serialisation and HTTP status codes.

### Unit Testing (Frontend)

- **`CustomerForm`:** Verify field-level validation error display, form submission behaviour in add/edit modes, and cancel navigation.
- **`CustomerList`:** Verify table rendering, empty-state message, delete confirmation flow.
- **`apiService`:** Verify correct HTTP methods, paths, and JSON payloads are sent.

### Integration Testing

- Start the full Spring Boot application with an in-memory H2 database (or a test MySQL instance).
- Execute each API endpoint with valid and invalid payloads and assert HTTP status codes and response bodies.
- Verify database state after create, update, and delete operations.

### Manual / Smoke Testing

- Start the application (`mvn spring-boot:run`) and navigate to `http://localhost:8080`.
- Verify the Customer_List loads as the default view.
- Add a customer with all valid fields → confirm 201 and list refresh.
- Attempt to add a customer with a duplicate email → confirm 409 notification.
- Edit a customer → confirm 200 and updated values in the list.
- Delete a customer with confirmation → confirm 204 and removal from list.
- Cancel deletion → confirm record remains.
- Verify `logs/application.log` contains expected INFO, WARN, and ERROR entries.
