# Requirements Document

## Introduction

This document defines the requirements for a standalone MCP (Model Context Protocol) server that wraps the existing Spring Boot Customer Onboarding REST API. The MCP server exposes customer CRUD operations as MCP tools so that Claude AI (or any MCP-compatible client) can invoke them through the standard MCP protocol. The application is a separate, standalone process that communicates with the Spring Boot backend over HTTP and with the MCP client over stdio or SSE transport.

## Glossary

- **MCP_Server**: The standalone application being built; implements the Model Context Protocol and exposes customer operations as tools.
- **MCP_Client**: An MCP-compatible AI host (e.g., Claude Desktop, Claude AI) that connects to the MCP_Server and invokes its tools.
- **Backend_API**: The existing Spring Boot Customer Onboarding REST API running at `http://localhost:8080/api/v1/customers`.
- **Tool**: An MCP-defined callable unit that the MCP_Client can discover and invoke; analogous to a function or API endpoint.
- **CustomerRequestPayload**: The set of fields required to create or update a customer: `firstName`, `lastName`, `email`, `phone`, `addressLine1`, `addressLine2` (optional), `city`, `state`, `postalCode`, `country`, `cardNumber`, `cvv`.
- **CustomerRecord**: The full customer data returned by the Backend_API, including `id`, all request fields, `createdAt`, and `updatedAt`.
- **ApiErrorResponse**: The JSON error body returned by the Backend_API on failure, containing an error message and HTTP status.
- **Transport**: The communication channel between the MCP_Client and the MCP_Server (stdio or HTTP/SSE).

---

## Requirements

### Requirement 1: MCP Server Initialization

**User Story:** As an MCP client operator, I want the MCP server to start up and register itself correctly, so that Claude AI can discover and use its tools.

#### Acceptance Criteria

1. THE MCP_Server SHALL expose a server name of `"customer-onboarding"` and a version string during MCP handshake.
2. WHEN the MCP_Server starts, THE MCP_Server SHALL register exactly four tools: `list_customers`, `create_customer`, `update_customer`, and `delete_customer`.
3. WHEN the MCP_Server starts, THE MCP_Server SHALL read the Backend_API base URL from an environment variable named `CUSTOMER_API_BASE_URL`, defaulting to `http://localhost:8080/api/v1/customers` if the variable is not set.
4. THE MCP_Server SHALL support stdio transport to allow integration with Claude Desktop and other MCP hosts.
5. IF the Backend_API base URL is malformed, THEN THE MCP_Server SHALL log a descriptive error message and exit with a non-zero status code.

---

### Requirement 2: List Customers Tool

**User Story:** As a Claude AI user, I want to retrieve all existing customers, so that I can review the current customer list.

#### Acceptance Criteria

1. THE MCP_Server SHALL expose a tool named `list_customers` that accepts no input parameters.
2. WHEN the `list_customers` tool is invoked, THE MCP_Server SHALL send a GET request to `{CUSTOMER_API_BASE_URL}/`.
3. WHEN the Backend_API returns HTTP 200, THE MCP_Server SHALL return the response body as a JSON-formatted text content block containing the array of CustomerRecord objects.
4. WHEN the Backend_API returns an empty array, THE MCP_Server SHALL return a text content block indicating that no customers exist.
5. IF the Backend_API returns an HTTP error status, THEN THE MCP_Server SHALL return a tool error response containing the HTTP status code and the ApiErrorResponse message.
6. IF the Backend_API is unreachable, THEN THE MCP_Server SHALL return a tool error response with a descriptive connectivity error message.

---

### Requirement 3: Create Customer Tool

**User Story:** As a Claude AI user, I want to create a new customer record, so that I can onboard a new customer through the AI interface.

#### Acceptance Criteria

1. THE MCP_Server SHALL expose a tool named `create_customer` that accepts a CustomerRequestPayload as its input schema.
2. THE MCP_Server SHALL declare `firstName`, `lastName`, `email`, `phone`, `addressLine1`, `city`, `state`, `postalCode`, `country`, `cardNumber`, and `cvv` as required fields in the `create_customer` tool input schema.
3. THE MCP_Server SHALL declare `addressLine2` as an optional field in the `create_customer` tool input schema.
4. WHEN the `create_customer` tool is invoked, THE MCP_Server SHALL send a POST request to `{CUSTOMER_API_BASE_URL}/` with the provided fields serialized as a JSON body.
5. WHEN the Backend_API returns HTTP 201, THE MCP_Server SHALL return the created CustomerRecord as a JSON-formatted text content block.
6. IF the Backend_API returns HTTP 409, THEN THE MCP_Server SHALL return a tool error response indicating that a customer with the provided email already exists.
7. IF the Backend_API returns HTTP 400, THEN THE MCP_Server SHALL return a tool error response containing the validation error details from the ApiErrorResponse.
8. IF the Backend_API is unreachable, THEN THE MCP_Server SHALL return a tool error response with a descriptive connectivity error message.

---

### Requirement 4: Update Customer Tool

**User Story:** As a Claude AI user, I want to update an existing customer's information, so that I can correct or refresh customer data through the AI interface.

#### Acceptance Criteria

1. THE MCP_Server SHALL expose a tool named `update_customer` that accepts a customer `id` (integer) and a CustomerRequestPayload as its input schema.
2. THE MCP_Server SHALL declare `id`, `firstName`, `lastName`, `email`, `phone`, `addressLine1`, `city`, `state`, `postalCode`, `country`, `cardNumber`, and `cvv` as required fields in the `update_customer` tool input schema.
3. THE MCP_Server SHALL declare `addressLine2` as an optional field in the `update_customer` tool input schema.
4. WHEN the `update_customer` tool is invoked, THE MCP_Server SHALL send a PUT request to `{CUSTOMER_API_BASE_URL}/{id}` with the provided fields serialized as a JSON body.
5. WHEN the Backend_API returns HTTP 200, THE MCP_Server SHALL return the updated CustomerRecord as a JSON-formatted text content block.
6. IF the Backend_API returns HTTP 404, THEN THE MCP_Server SHALL return a tool error response indicating that no customer with the provided `id` exists.
7. IF the Backend_API returns HTTP 409, THEN THE MCP_Server SHALL return a tool error response indicating that the new email is already in use by another customer.
8. IF the Backend_API returns HTTP 400, THEN THE MCP_Server SHALL return a tool error response containing the validation error details from the ApiErrorResponse.
9. IF the Backend_API is unreachable, THEN THE MCP_Server SHALL return a tool error response with a descriptive connectivity error message.

---

### Requirement 5: Delete Customer Tool

**User Story:** As a Claude AI user, I want to delete a customer record by ID, so that I can remove customers that are no longer needed.

#### Acceptance Criteria

1. THE MCP_Server SHALL expose a tool named `delete_customer` that accepts a customer `id` (integer) as its only required input parameter.
2. WHEN the `delete_customer` tool is invoked, THE MCP_Server SHALL send a DELETE request to `{CUSTOMER_API_BASE_URL}/{id}`.
3. WHEN the Backend_API returns HTTP 204, THE MCP_Server SHALL return a text content block confirming that the customer with the given `id` was successfully deleted.
4. IF the Backend_API returns HTTP 404, THEN THE MCP_Server SHALL return a tool error response indicating that no customer with the provided `id` exists.
5. IF the Backend_API is unreachable, THEN THE MCP_Server SHALL return a tool error response with a descriptive connectivity error message.

---

### Requirement 6: Input Validation

**User Story:** As a Claude AI user, I want the MCP server to validate tool inputs before forwarding them to the backend, so that I receive clear feedback when I provide incorrect data.

#### Acceptance Criteria

1. WHEN the `create_customer` or `update_customer` tool is invoked with an `email` field that does not match the pattern `[^@]+@[^@]+\.[^@]+`, THEN THE MCP_Server SHALL return a tool error response indicating that the email format is invalid, without forwarding the request to the Backend_API.
2. WHEN the `create_customer` or `update_customer` tool is invoked with a `cardNumber` field that does not consist of 13 to 19 digits, THEN THE MCP_Server SHALL return a tool error response indicating that the card number must be 13–19 digits, without forwarding the request to the Backend_API.
3. WHEN the `create_customer` or `update_customer` tool is invoked with a `cvv` field that does not consist of exactly 3 digits, THEN THE MCP_Server SHALL return a tool error response indicating that the CVV must be exactly 3 digits, without forwarding the request to the Backend_API.
4. WHEN the `update_customer` or `delete_customer` tool is invoked with an `id` that is not a positive integer, THEN THE MCP_Server SHALL return a tool error response indicating that the customer ID must be a positive integer, without forwarding the request to the Backend_API.

---

### Requirement 7: Error Handling and Observability

**User Story:** As an MCP server operator, I want the server to handle errors gracefully and emit structured logs, so that I can diagnose issues without disrupting the MCP client session.

#### Acceptance Criteria

1. WHEN any tool invocation results in an unhandled exception, THE MCP_Server SHALL catch the exception, log the stack trace to stderr, and return a tool error response with a generic error message to the MCP_Client.
2. THE MCP_Server SHALL log each outbound HTTP request to the Backend_API at DEBUG level, including the HTTP method, URL, and request body (with `cardNumber` and `cvv` values masked).
3. THE MCP_Server SHALL log each inbound HTTP response from the Backend_API at DEBUG level, including the HTTP status code and response body.
4. THE MCP_Server SHALL write all log output to stderr so that stdout remains reserved exclusively for MCP protocol messages when using stdio transport.
5. WHEN the MCP_Server starts successfully, THE MCP_Server SHALL log a startup message at INFO level indicating the server name, version, and configured Backend_API base URL.

---

### Requirement 8: Configuration and Packaging

**User Story:** As a developer, I want the MCP server to be easy to configure and run, so that I can integrate it into a Claude Desktop setup with minimal effort.

#### Acceptance Criteria

1. THE MCP_Server SHALL be implemented as a standalone Python application using the `mcp` SDK (version 1.x).
2. THE MCP_Server SHALL declare all runtime dependencies in a `pyproject.toml` or `requirements.txt` file so that the environment can be reproduced with a single install command.
3. THE MCP_Server SHALL provide a `README.md` that documents how to install dependencies, configure the `CUSTOMER_API_BASE_URL` environment variable, and add the server to a Claude Desktop `claude_desktop_config.json`.
4. THE MCP_Server SHALL be runnable with the command `python server.py` from the project root directory.
5. WHERE the operator prefers `uv` as the package manager, THE MCP_Server SHALL be runnable with `uv run server.py` without additional setup steps beyond `uv sync`.
