# Implementation Plan: MIT Customer Onboarding

## Overview

Implement a full-stack Spring Boot + React JS single-page application for customer onboarding. The backend exposes a REST API at `/api/v1/customers` backed by MySQL, and the React frontend is built as static assets served directly from the Spring Boot JAR. Tasks are ordered so the database and backend are established first, then the frontend is wired in.

## Tasks

- [x] 1. Set up the Maven project structure and core dependencies
  - Create a Spring Boot 3.x project with JDK 21 using Maven
  - Add dependencies: `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `mysql-connector-j`, `log4j2` (exclude default Logback)
  - Configure `application.properties` with datasource URL (`jdbc:mysql://localhost:3306/mit_customer_onboarding`), username `root`, password `root`, and `spring.jpa.hibernate.ddl-auto=validate`
  - Exclude `spring-boot-starter-logging` and add `spring-boot-starter-log4j2`
  - _Requirements: 8.1, 9.1, 9.3_

- [x] 2. Create the MySQL schema and customers table
  - Write and execute the DDL script to create schema `mit_customer_onboarding` and table `customers` with all columns defined in the design (`id`, `first_name`, `last_name`, `email`, `phone`, `address_line1`, `address_line2`, `city`, `state`, `postal_code`, `country`, `card_number`, `cvv`, `created_at`, `updated_at`)
  - Enforce NOT NULL constraints on all required fields and UNIQUE constraint on `email`
  - Place the script at `src/main/resources/schema.sql` for reference (do not use Spring auto-run; run manually)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 3. Implement the Log4j2 configuration
  - Create `src/main/resources/log4j2.xml` with a `ConsoleAppender` (stdout) and a `RollingFileAppender` writing to `logs/application.log` with daily/size-based rolling policy
  - Set root log level to INFO; set package-level logger for the application to DEBUG
  - _Requirements: 8.1, 8.6_

- [x] 4. Implement the JPA entity and DTOs
  - [x] 4.1 Create the `Customer` JPA entity
    - Annotate with `@Entity`, `@Table(name = "customers", schema = "mit_customer_onboarding")`
    - Map all columns with correct `@Column` constraints (nullable, length, unique)
    - Add `@PrePersist` / `@PreUpdate` hooks to set `createdAt` and `updatedAt`
    - Generate getters and setters for all fields
    - _Requirements: 1.3, 1.4, 1.5_

  - [x] 4.2 Create `CustomerRequestDto` with Bean Validation annotations
    - `@NotBlank` on all required fields; `@Email` on `email`; `@Pattern(regexp = "\\d{13,19}")` on `cardNumber`; `@Pattern(regexp = "\\d{3}")` on `cvv`
    - `addressLine2` is optional (no `@NotBlank`)
    - _Requirements: 2.3, 2.5, 2.6, 2.7_

  - [x] 4.3 Create `CustomerResponseDto` mirroring all entity fields including `id`, `createdAt`, `updatedAt`
    - _Requirements: 2.2, 4.2_

  - [x] 4.4 Create `ApiErrorResponse` record/class with fields: `timestamp`, `status`, `error`, `message`, `fieldErrors`
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7_

- [x] 5. Implement the repository and service layers
  - [x] 5.1 Create `CustomerRepository` extending `JpaRepository<Customer, Long>`
    - Add `Optional<Customer> findByEmail(String email)` method
    - _Requirements: 1.5, 2.4, 4.5_

  - [x] 5.2 Create `CustomerNotFoundException` and `DuplicateEmailException` custom exceptions
    - _Requirements: 4.3, 5.4, 2.4, 4.5_

  - [x] 5.3 Implement `CustomerService` with methods: `getAllCustomers()`, `createCustomer(CustomerRequestDto)`, `updateCustomer(Long id, CustomerRequestDto)`, `deleteCustomer(Long id)`
    - `getAllCustomers`: call `findAll()`, log INFO with record count, return list of `CustomerResponseDto`
    - `createCustomer`: check email uniqueness (throw `DuplicateEmailException` if taken), map DTO → entity, save, log INFO with new `id`, return `CustomerResponseDto`
    - `updateCustomer`: find by id (throw `CustomerNotFoundException` if absent), check email uniqueness excluding current record, update fields, save, log INFO with `id`, return `CustomerResponseDto`
    - `deleteCustomer`: find by id (throw `CustomerNotFoundException` if absent), delete, log INFO with `id`
    - Log WARN on validation-related service checks; log ERROR on unexpected exceptions
    - _Requirements: 2.2, 2.4, 2.8, 3.2, 3.5, 4.2, 4.3, 4.5, 4.6, 5.2, 5.4, 5.5_

- [x] 6. Implement the REST controller and global exception handler
  - [x] 6.1 Create `CustomerController` mapped to `/api/v1/customers`
    - `GET /` → `getAllCustomers()` → 200
    - `POST /` → `createCustomer(@Valid @RequestBody)` → 201
    - `PUT /{id}` → `updateCustomer(id, @Valid @RequestBody)` → 200
    - `DELETE /{id}` → `deleteCustomer(id)` → 204
    - _Requirements: 2.2, 3.2, 4.2, 5.2, 9.3_

  - [x] 6.2 Create `GlobalExceptionHandler` annotated with `@ControllerAdvice`
    - `MethodArgumentNotValidException` → 400 with field-level errors in `ApiErrorResponse`; log WARN
    - `CustomerNotFoundException` → 404; log WARN
    - `DuplicateEmailException` → 409; log WARN
    - `DataAccessException` → 503; log ERROR with stack trace
    - Generic `Exception` → 500; log ERROR with stack trace
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 4.3, 4.4, 4.5, 5.4, 8.4, 8.5_

- [x] 7. Implement the request logging filter
  - Create `RequestLoggingFilter` extending `OncePerRequestFilter`
  - Log every incoming request at INFO level: HTTP method + request URI
  - Register the filter as a Spring `@Component`
  - _Requirements: 8.3_

- [x] 8. Checkpoint — verify backend compiles and API is reachable
  - Run `mvn clean package -DskipTests` and confirm the JAR builds without errors
  - Start the app with `mvn spring-boot:run` and confirm startup INFO log with port 8080
  - Smoke-test the API with curl or Postman: `GET /api/v1/customers` should return `[]` with 200
  - Confirm `logs/application.log` is created and contains request log entries
  - Ask the user if any issues arise before proceeding to the frontend

- [x] 9. Scaffold the React frontend project
  - Inside the repo root, create a `frontend/` directory and initialise a React app (e.g., `npx create-react-app frontend` or Vite equivalent)
  - Remove boilerplate files not needed (default logo, test stubs, etc.)
  - Add a `build` script in `frontend/package.json` that outputs to `frontend/build`
  - _Requirements: 6.1, 9.2_

- [x] 10. Implement `apiService.js`
  - Create `frontend/src/apiService.js` with functions: `getCustomers()`, `createCustomer(data)`, `updateCustomer(id, data)`, `deleteCustomer(id)`
  - All functions use the browser `fetch` API with base path `/api/v1/customers`
  - Each function returns the parsed JSON response or throws an error with the parsed `ApiErrorResponse`
  - _Requirements: 9.2, 9.3_

- [x] 11. Implement the `Notification` component
  - Create `frontend/src/components/Notification.jsx`
  - Accepts `message` (string) and `type` (`success` | `error`) props
  - Renders a green banner for success and a red banner for error
  - Auto-dismisses after 4 seconds using `useEffect`
  - _Requirements: 7.3, 7.4_

- [x] 12. Implement the `CustomerList` component
  - Create `frontend/src/components/CustomerList.jsx`
  - On mount, call `apiService.getCustomers()` and store results in state
  - Render a table with columns: `id`, `first_name`, `last_name`, `email`, `phone`, `city`, `country`, Edit button, Delete button
  - When the list is empty, display "No customers found"
  - Delete button: show `window.confirm`; on confirmation call `apiService.deleteCustomer(id)`, refresh list, show success notification; on cancel do nothing
  - "Add Customer" button: call `onAddCustomer` prop to switch view
  - Edit button: call `onEditCustomer(customer)` prop to switch view
  - Display error notification if API call fails
  - _Requirements: 3.1, 3.3, 3.4, 5.1, 5.2, 5.3, 6.2, 6.3, 6.4, 7.3, 7.4_

- [x] 13. Implement the `CustomerForm` component
  - Create `frontend/src/components/CustomerForm.jsx`
  - Accepts `customer` prop (null for add mode, populated object for edit mode) and `onSuccess` / `onCancel` callbacks
  - Controlled form with local state for all fields: `firstName`, `lastName`, `email`, `phone`, `addressLine1`, `addressLine2`, `city`, `state`, `postalCode`, `country`, `cardNumber`, `cvv`
  - In edit mode, pre-populate all fields from the `customer` prop on mount
  - On submit: call `apiService.createCustomer` (add) or `apiService.updateCustomer` (edit); on success call `onSuccess()` and show success notification; on 400 display field-level errors adjacent to each input; on 409/404 show top-level error notification; on 5xx show generic error notification
  - "Cancel / Back" button calls `onCancel()` without saving
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 4.2, 4.3, 4.4, 4.5, 6.3, 6.4, 6.5, 6.6, 7.2, 7.4_

- [x] 14. Implement the root `App` component and apply theming
  - Create/update `frontend/src/App.jsx`
  - Manage view state: `list` (default) | `add` | `edit`; store `selectedCustomer` for edit mode
  - Render `CustomerList` when view is `list`; render `CustomerForm` when view is `add` or `edit`
  - Pass appropriate callbacks: `onAddCustomer`, `onEditCustomer`, `onSuccess`, `onCancel`
  - Apply a consistent CSS theme: primary blue tones, white backgrounds, accent colours for action buttons; ensure layout is responsive at ≥1024px
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 7.5_

- [x] 15. Wire the frontend build into the Spring Boot backend
  - Add a Maven `exec-maven-plugin` (or `frontend-maven-plugin`) configuration in `pom.xml` to run `npm install` and `npm run build` inside `frontend/` during the `generate-resources` phase
  - Copy the contents of `frontend/build` (or `frontend/dist`) to `src/main/resources/static` as part of the build
  - Add a Spring MVC fallback controller (or `ResourceHttpRequestHandler` config) to serve `index.html` for any non-API path so the SPA handles its own routing
  - _Requirements: 9.1, 9.2_

- [x] 16. Final checkpoint — full end-to-end verification
  - Run `mvn clean package` to build both frontend and backend into a single JAR
  - Start the application and navigate to `http://localhost:8080`
  - Verify the Customer_List loads as the default view
  - Add a customer with all valid fields → confirm 201 and list refresh with success notification
  - Attempt to add a customer with a duplicate email → confirm 409 error notification
  - Edit a customer → confirm 200 and updated values in the list
  - Delete a customer with confirmation → confirm 204 and removal from list
  - Cancel deletion → confirm record remains
  - Verify `logs/application.log` contains INFO, WARN, and ERROR entries as expected
  - Ask the user if any issues arise

## Notes

- No automated test cases are required for this feature; all verification is done manually per the checklist in task 16
- The `addressLine2` field is the only optional field in the customer form
- The frontend build output directory must be cleaned and regenerated on each `mvn clean package` run to avoid stale assets
- DB credentials are `root` / `root`; update `application.properties` if the local MySQL instance uses different credentials
- All API error responses follow the `ApiErrorResponse` structure defined in the design document
