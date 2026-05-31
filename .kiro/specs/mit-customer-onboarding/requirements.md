# Requirements Document

## Introduction

MIT Customer Onboarding is a single-page web application that enables staff to manage customer records through a clean, intuitive interface. The application provides full CRUD (Create, Read, Update, Delete) operations on customer data including personal information and payment card details. The backend is built with Spring Boot (JDK 21), the frontend with React JS, and data is persisted in a local MySQL database. Apache Log4j is used throughout the backend for structured logging.

## Glossary

- **Application**: The MIT Customer Onboarding single-page web application
- **Backend**: The Spring Boot REST API service running on JDK 21
- **Frontend**: The React JS single-page application served to the browser
- **Customer**: A record containing personal and payment card information managed by the Application
- **Customer_Form**: The UI component used to add or update a Customer record
- **Customer_List**: The UI component that displays all Customer records in a tabular view
- **API**: The RESTful HTTP interface exposed by the Backend
- **Database**: The local MySQL instance storing Customer records
- **Logger**: The Apache Log4j logging component used by the Backend
- **CVV**: Card Verification Value, a 3-digit security code on a payment card

---

## Requirements

### Requirement 1: Customer Data Model

**User Story:** As a staff member, I want a well-defined customer record structure, so that all relevant personal and payment information is captured consistently.

#### Acceptance Criteria

1. THE Database SHALL contain a schema named `mit_customer_onboarding`.
2. THE Database SHALL contain a single table named `customers` within the `mit_customer_onboarding` schema.
3. THE `customers` table SHALL store the following fields: `id` (auto-generated primary key), `first_name`, `last_name`, `email`, `phone`, `address_line1`, `address_line2`, `city`, `state`, `postal_code`, `country`, `card_number`, `cvv`, `created_at`, and `updated_at`.
4. THE Database SHALL enforce that `first_name`, `last_name`, `email`, `phone`, `address_line1`, `city`, `state`, `postal_code`, `country`, `card_number`, and `cvv` are non-null fields.
5. THE Database SHALL enforce that the `email` field is unique across all Customer records.

---

### Requirement 2: Add Customer

**User Story:** As a staff member, I want to add a new customer, so that I can onboard new customers into the system.

#### Acceptance Criteria

1. THE Frontend SHALL display a Customer_Form with input fields for all Customer attributes defined in Requirement 1.
2. WHEN a staff member submits the Customer_Form with all required fields populated, THE Backend SHALL persist the new Customer record to the Database and return the created record with HTTP status 201.
3. WHEN a staff member submits the Customer_Form with one or more required fields missing, THE Backend SHALL return a descriptive validation error with HTTP status 400.
4. WHEN a staff member submits the Customer_Form with an email address that already exists in the Database, THE Backend SHALL return a conflict error with HTTP status 409.
5. WHEN a staff member submits the Customer_Form with an invalid email format, THE Backend SHALL return a descriptive validation error with HTTP status 400.
6. WHEN a staff member submits the Customer_Form with a `card_number` that is not between 13 and 19 digits, THE Backend SHALL return a descriptive validation error with HTTP status 400.
7. WHEN a staff member submits the Customer_Form with a `cvv` that is not exactly 3 digits, THE Backend SHALL return a descriptive validation error with HTTP status 400.
8. WHEN a new Customer record is successfully created, THE Logger SHALL log an INFO-level message containing the new customer's `id`.
9. IF the Database is unavailable during a create operation, THEN THE Backend SHALL return an error response with HTTP status 503 and THE Logger SHALL log an ERROR-level message with the exception details.

---

### Requirement 3: View Customer List

**User Story:** As a staff member, I want to view a list of all customers, so that I can see who has been onboarded.

#### Acceptance Criteria

1. THE Frontend SHALL display a Customer_List showing all Customer records retrieved from the Backend.
2. WHEN the Customer_List page loads, THE Frontend SHALL send a GET request to the API and THE Backend SHALL return all Customer records with HTTP status 200.
3. THE Customer_List SHALL display the following columns for each Customer: `id`, `first_name`, `last_name`, `email`, `phone`, `city`, `country`, and action buttons for Edit and Delete.
4. WHEN no Customer records exist in the Database, THE Backend SHALL return an empty array with HTTP status 200 and THE Frontend SHALL display a message indicating no customers are found.
5. WHEN the Customer_List is successfully retrieved, THE Logger SHALL log an INFO-level message with the count of records returned.
6. IF the Database is unavailable during a list operation, THEN THE Backend SHALL return an error response with HTTP status 503 and THE Logger SHALL log an ERROR-level message with the exception details.

---

### Requirement 4: Update Customer

**User Story:** As a staff member, I want to update an existing customer's information, so that I can keep customer records accurate and current.

#### Acceptance Criteria

1. WHEN a staff member clicks the Edit action for a Customer in the Customer_List, THE Frontend SHALL populate the Customer_Form with the selected Customer's existing data.
2. WHEN a staff member submits the Customer_Form with updated data for an existing Customer, THE Backend SHALL update the corresponding record in the Database and return the updated record with HTTP status 200.
3. WHEN a staff member submits an update for a Customer `id` that does not exist in the Database, THE Backend SHALL return an error with HTTP status 404.
4. WHEN a staff member submits the Customer_Form with one or more required fields missing during an update, THE Backend SHALL return a descriptive validation error with HTTP status 400.
5. WHEN a staff member submits an update with an email address already used by a different Customer record, THE Backend SHALL return a conflict error with HTTP status 409.
6. WHEN a Customer record is successfully updated, THE Logger SHALL log an INFO-level message containing the updated customer's `id`.
7. IF the Database is unavailable during an update operation, THEN THE Backend SHALL return an error response with HTTP status 503 and THE Logger SHALL log an ERROR-level message with the exception details.

---

### Requirement 5: Delete Customer

**User Story:** As a staff member, I want to delete a customer record, so that I can remove customers who are no longer relevant.

#### Acceptance Criteria

1. WHEN a staff member clicks the Delete action for a Customer in the Customer_List, THE Frontend SHALL display a confirmation prompt before proceeding.
2. WHEN a staff member confirms the deletion, THE Frontend SHALL send a DELETE request to the API and THE Backend SHALL remove the Customer record from the Database and return HTTP status 204.
3. WHEN a staff member cancels the deletion prompt, THE Frontend SHALL take no action and the Customer record SHALL remain in the Database.
4. WHEN a DELETE request is received for a Customer `id` that does not exist in the Database, THE Backend SHALL return an error with HTTP status 404.
5. WHEN a Customer record is successfully deleted, THE Logger SHALL log an INFO-level message containing the deleted customer's `id`.
6. IF the Database is unavailable during a delete operation, THEN THE Backend SHALL return an error response with HTTP status 503 and THE Logger SHALL log an ERROR-level message with the exception details.

---

### Requirement 6: Single-Page Application Navigation

**User Story:** As a staff member, I want to navigate between the customer list and the customer form without full page reloads, so that the experience is fast and seamless.

#### Acceptance Criteria

1. THE Frontend SHALL render all views within a single HTML page without full browser page reloads.
2. THE Frontend SHALL display the Customer_List as the default view when the Application is first loaded.
3. WHEN a staff member clicks the "Add Customer" button, THE Frontend SHALL transition to the Customer_Form in add mode.
4. WHEN a staff member clicks the Edit action on a Customer record, THE Frontend SHALL transition to the Customer_Form in edit mode pre-populated with that Customer's data.
5. WHEN a staff member clicks a "Cancel" or "Back" button on the Customer_Form, THE Frontend SHALL return to the Customer_List view.
6. WHEN a Customer record is successfully created or updated, THE Frontend SHALL return to the Customer_List view and display the updated list.

---

### Requirement 7: UI Appearance and Theming

**User Story:** As a staff member, I want a visually appealing interface, so that the application is pleasant and easy to use.

#### Acceptance Criteria

1. THE Frontend SHALL apply a consistent color theme across all views using a professional palette (primary blue tones with white backgrounds and accent colors for actions).
2. THE Frontend SHALL display form validation error messages adjacent to the relevant input fields.
3. THE Frontend SHALL display a success notification when a Customer record is successfully created, updated, or deleted.
4. THE Frontend SHALL display an error notification when the API returns an error response.
5. THE Frontend SHALL be responsive and render correctly on screen widths of 1024px and above.

---

### Requirement 8: Logging

**User Story:** As a developer, I want structured logs throughout the backend, so that I can diagnose issues and monitor application behavior.

#### Acceptance Criteria

1. THE Backend SHALL use the Apache Log4j library for all logging.
2. THE Logger SHALL log an INFO-level message when the Backend application starts successfully, including the port number.
3. THE Logger SHALL log an INFO-level message for every incoming HTTP request, including the HTTP method and request URI.
4. THE Logger SHALL log a WARN-level message when a validation error occurs, including the field name and the invalid value.
5. THE Logger SHALL log an ERROR-level message with a full stack trace when an unhandled exception occurs.
6. THE Backend SHALL write log output to both the console and a rolling file named `logs/application.log`.

---

### Requirement 9: Application Accessibility

**User Story:** As a staff member, I want to access the application through a standard web browser, so that no additional software installation is required.

#### Acceptance Criteria

1. WHEN the Backend is running, THE Application SHALL be accessible via a web browser at `http://localhost:8080`.
2. THE Frontend SHALL be served by the Backend as static resources from the same origin to avoid cross-origin issues.
3. THE Backend SHALL expose the REST API under the base path `/api/v1/customers`.
