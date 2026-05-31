# Implementation Plan: mit-customer-onboarding-mcp

## Overview

Build a standalone Python MCP server in `mcp-server/` that wraps the Spring Boot Customer Onboarding REST API. The server uses FastMCP (`mcp` SDK 1.x) for tool registration, `httpx.AsyncClient` for outbound HTTP calls, and exposes four tools: `list_customers`, `create_customer`, `update_customer`, and `delete_customer`. All log output goes to stderr; stdout is reserved for MCP protocol messages.

## Tasks

- [x] 1. Set up project structure and packaging
  - Create the `mcp-server/` directory with `server.py`, `pyproject.toml` (or `requirements.txt`), and a `tests/` sub-directory with `__init__.py`
  - Declare runtime dependencies: `mcp>=1.0,<2.0`, `httpx>=0.27`
  - Declare dev/test dependencies: `pytest`, `pytest-asyncio`, `hypothesis`, `pytest-httpx`
  - Add a `README.md` documenting install steps, `CUSTOMER_API_BASE_URL` configuration, and the Claude Desktop `claude_desktop_config.json` snippet
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 2. Implement logging setup and startup validation
  - [x] 2.1 Configure Python `logging` to write to `sys.stderr` at DEBUG level inside `server.py`
    - Use a named logger (e.g., `logger = logging.getLogger("customer-onboarding")`)
    - Ensure no handler writes to stdout
    - _Requirements: 7.4_
  - [x] 2.2 Read and validate `CUSTOMER_API_BASE_URL` at module load time
    - Default to `http://localhost:8080/api/v1/customers` when the env var is absent
    - Use `urllib.parse.urlparse` to check that the scheme is `http` or `https`; call `sys.exit(1)` with a descriptive stderr log if invalid
    - Log an INFO startup message with server name, version, and resolved base URL
    - _Requirements: 1.3, 1.5, 7.5_
  - [x] 2.3 Write unit tests for startup behaviour (`tests/test_startup.py`)
    - Test that the server name is `"customer-onboarding"` and version is present
    - Test that exactly four tools are registered: `list_customers`, `create_customer`, `update_customer`, `delete_customer`
    - Test that a missing `CUSTOMER_API_BASE_URL` env var falls back to the default URL
    - Test that a malformed URL causes `sys.exit(1)` and logs to stderr
    - Test that the startup INFO log is written to stderr (not stdout)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.4, 7.5_

- [x] 3. Implement validation helpers
  - [x] 3.1 Write `validate_email`, `validate_card_number`, `validate_cvv`, and `validate_customer_id` functions in `server.py`
    - `validate_email`: reject strings not matching `[^@]+@[^@]+\.[^@]+`
    - `validate_card_number`: reject strings not matching `^\d{13,19}$`
    - `validate_cvv`: reject strings not matching `^\d{3}$`
    - `validate_customer_id`: reject values that are not positive integers (≤ 0, floats, non-integers)
    - Each helper raises `ValueError` with a descriptive message on failure
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 3.2 Write property test for invalid email rejection (`tests/test_validation.py`)
    - **Property 8: Invalid email is rejected before HTTP call**
    - **Validates: Requirements 6.1**
  - [x] 3.3 Write property test for invalid card number rejection (`tests/test_validation.py`)
    - **Property 9: Invalid card number is rejected before HTTP call**
    - **Validates: Requirements 6.2**
  - [x] 3.4 Write property test for invalid CVV rejection (`tests/test_validation.py`)
    - **Property 10: Invalid CVV is rejected before HTTP call**
    - **Validates: Requirements 6.3**
  - [x] 3.5 Write property test for non-positive customer ID rejection (`tests/test_validation.py`)
    - **Property 11: Non-positive customer ID is rejected before HTTP call**
    - **Validates: Requirements 6.4**

- [-] 4. Implement the shared `httpx.AsyncClient` and request/response logging
  - [x] 4.1 Create a module-level `httpx.AsyncClient` in `server.py`
    - Set `base_url` to the resolved `CUSTOMER_API_BASE_URL`, `timeout=30`, and headers `Content-Type: application/json`, `Accept: application/json`
    - _Requirements: 1.3_
  - [x] 4.2 Implement a `_log_request` helper that logs method, URL, and masked body at DEBUG level
    - Mask `cardNumber` and `cvv` values (replace with `"****"`) before logging
    - _Requirements: 7.2_
  - [x] 4.3 Implement a `_log_response` helper that logs HTTP status code and response body at DEBUG level
    - _Requirements: 7.3_
  - [-] 4.4 Write property test for request log masking (`tests/test_logging.py`)
    - **Property 12: Outbound request logs mask sensitive fields**
    - **Validates: Requirements 7.2**
  - [ ] 4.5 Write property test for response log content (`tests/test_logging.py`)
    - **Property 13: Inbound response logs contain status and body**
    - **Validates: Requirements 7.3**

- [ ] 5. Checkpoint — Ensure all tests pass so far
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement the `list_customers` tool
  - [x] 6.1 Register `list_customers` with `@mcp.tool()` in `server.py`
    - Send `GET {base_url}/`; call `_log_request` and `_log_response`
    - On HTTP 200 with a non-empty array: return JSON-formatted text content block
    - On HTTP 200 with an empty array: return `"No customers found."`
    - On HTTP error: parse `ApiErrorResponse` and return tool error with status + message
    - On `httpx.ConnectError` / `httpx.TimeoutException`: return connectivity tool error
    - Wrap entire handler in `try/except Exception` to catch unhandled errors, log stack trace to stderr, return generic tool error
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 7.1_
  - [ ] 6.2 Write property test for `list_customers` response completeness (`tests/test_list_customers.py`)
    - **Property 1: list_customers response contains all backend records**
    - **Validates: Requirements 2.3**
  - [ ] 6.3 Write property test for HTTP error propagation in `list_customers` (`tests/test_list_customers.py`)
    - **Property 2: HTTP error responses are propagated as tool errors**
    - **Validates: Requirements 2.5**
  - [ ] 6.4 Write unit tests for `list_customers` edge cases (`tests/test_list_customers.py`)
    - Test empty array response returns "No customers found."
    - Test connectivity error returns tool error with descriptive message
    - Test unhandled exception returns generic tool error and logs to stderr
    - _Requirements: 2.4, 2.6, 7.1_

- [ ] 7. Implement the `create_customer` tool
  - [x] 7.1 Register `create_customer` with `@mcp.tool()` in `server.py`
    - Declare all required fields (`firstName`, `lastName`, `email`, `phone`, `addressLine1`, `city`, `state`, `postalCode`, `country`, `cardNumber`, `cvv`) and optional `addressLine2` in the function signature
    - Run `validate_email`, `validate_card_number`, `validate_cvv` before any HTTP call; return tool error on `ValueError`
    - Send `POST {base_url}/` with the full payload as JSON body; call `_log_request` (masked) and `_log_response`
    - On HTTP 201: return created `CustomerRecord` as JSON-formatted text content block
    - On HTTP 409: return tool error indicating duplicate email
    - On HTTP 400: return tool error with validation details from `ApiErrorResponse`
    - On connectivity error: return descriptive tool error
    - Wrap in `try/except Exception` for unhandled errors
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 6.1, 6.2, 6.3, 7.1_
  - [ ] 7.2 Write property test for `create_customer` POST body fidelity (`tests/test_create_customer.py`)
    - **Property 3: create_customer POST body matches tool input**
    - **Validates: Requirements 3.4**
  - [ ] 7.3 Write property test for `create_customer` success response (`tests/test_create_customer.py`)
    - **Property 4: create_customer success response contains the returned record**
    - **Validates: Requirements 3.5**
  - [ ] 7.4 Write unit tests for `create_customer` error paths (`tests/test_create_customer.py`)
    - Test HTTP 409 returns duplicate-email tool error
    - Test HTTP 400 returns validation-detail tool error
    - Test connectivity error returns descriptive tool error
    - Test invalid email / card / CVV returns tool error without making HTTP call
    - _Requirements: 3.6, 3.7, 3.8, 6.1, 6.2, 6.3_

- [ ] 8. Implement the `update_customer` tool
  - [x] 8.1 Register `update_customer` with `@mcp.tool()` in `server.py`
    - Declare `id` (int, required) plus all `CustomerRequestPayload` fields (same as `create_customer`)
    - Run `validate_customer_id`, `validate_email`, `validate_card_number`, `validate_cvv` before any HTTP call; return tool error on `ValueError`
    - Send `PUT {base_url}/{id}` with the payload as JSON body; call `_log_request` (masked) and `_log_response`
    - On HTTP 200: return updated `CustomerRecord` as JSON-formatted text content block
    - On HTTP 404: return tool error indicating customer not found
    - On HTTP 409: return tool error indicating email conflict
    - On HTTP 400: return tool error with validation details from `ApiErrorResponse`
    - On connectivity error: return descriptive tool error
    - Wrap in `try/except Exception` for unhandled errors
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 6.1, 6.2, 6.3, 6.4, 7.1_
  - [ ] 8.2 Write property test for `update_customer` PUT URL and body fidelity (`tests/test_update_customer.py`)
    - **Property 5: update_customer PUT URL and body match tool input**
    - **Validates: Requirements 4.4**
  - [ ] 8.3 Write property test for `update_customer` success response (`tests/test_update_customer.py`)
    - **Property 4: create_customer and update_customer success response contains the returned record**
    - **Validates: Requirements 4.5**
  - [ ] 8.4 Write unit tests for `update_customer` error paths (`tests/test_update_customer.py`)
    - Test HTTP 404 returns not-found tool error
    - Test HTTP 409 returns email-conflict tool error
    - Test HTTP 400 returns validation-detail tool error
    - Test connectivity error returns descriptive tool error
    - Test invalid id / email / card / CVV returns tool error without making HTTP call
    - _Requirements: 4.6, 4.7, 4.8, 4.9, 6.1, 6.2, 6.3, 6.4_

- [ ] 9. Implement the `delete_customer` tool
  - [x] 9.1 Register `delete_customer` with `@mcp.tool()` in `server.py`
    - Declare `id` (int, required) as the only parameter
    - Run `validate_customer_id` before any HTTP call; return tool error on `ValueError`
    - Send `DELETE {base_url}/{id}`; call `_log_request` and `_log_response`
    - On HTTP 204: return `"Customer {id} successfully deleted."`
    - On HTTP 404: return tool error indicating customer not found
    - On connectivity error: return descriptive tool error
    - Wrap in `try/except Exception` for unhandled errors
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.4, 7.1_
  - [ ] 9.2 Write property test for `delete_customer` DELETE URL fidelity (`tests/test_delete_customer.py`)
    - **Property 6: delete_customer DELETE URL matches tool input id**
    - **Validates: Requirements 5.2**
  - [ ] 9.3 Write property test for `delete_customer` success confirmation (`tests/test_delete_customer.py`)
    - **Property 7: delete_customer success confirmation contains the id**
    - **Validates: Requirements 5.3**
  - [ ] 9.4 Write unit tests for `delete_customer` error paths (`tests/test_delete_customer.py`)
    - Test HTTP 404 returns not-found tool error
    - Test connectivity error returns descriptive tool error
    - Test non-positive id returns tool error without making HTTP call
    - _Requirements: 5.4, 5.5, 6.4_

- [ ] 10. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Wire everything together and verify end-to-end
  - [x] 11.1 Add the `if __name__ == "__main__": mcp.run(transport="stdio")` entry point to `server.py`
    - Confirm the server is runnable with `python server.py` and `uv run server.py`
    - _Requirements: 1.4, 8.4, 8.5_
  - [ ] 11.2 Write integration smoke tests (`tests/test_startup.py`)
    - Import `server` module and assert `mcp.name == "customer-onboarding"`
    - Assert the four expected tool names are registered
    - Assert all log handlers write to `sys.stderr` only
    - _Requirements: 1.1, 1.2, 7.4_

- [ ] 12. Final checkpoint — Ensure all tests pass
  - Run `pytest tests/ -v` from `mcp-server/` and confirm all tests pass. Ask the user if any questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use `hypothesis` with `@settings(max_examples=100)` and a comment referencing the design property number
- All HTTP calls are mocked in tests using `pytest-httpx` or `unittest.mock`; no live backend is required to run the test suite
- `cardNumber` and `cvv` must never appear unmasked in any log output
- stdout must remain clean (MCP protocol only); all logging goes to stderr
