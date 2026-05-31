# Design Document

## Feature: mit-customer-onboarding-mcp

---

## Overview

This document describes the design for a standalone Python MCP (Model Context Protocol) server that wraps the existing Spring Boot Customer Onboarding REST API. The server exposes four MCP tools — `list_customers`, `create_customer`, `update_customer`, and `delete_customer` — so that Claude AI (or any MCP-compatible client) can perform customer CRUD operations through the standard MCP protocol.

The server is a separate project directory (`mcp-server/`) within the workspace. It communicates with the Spring Boot backend over HTTP using `httpx` and with the MCP client over stdio transport using the official `mcp` Python SDK (version 1.x / FastMCP).

**Key design decisions:**

- **FastMCP** (the high-level API in `mcp` SDK 1.x) is used instead of the low-level SDK to reduce boilerplate. Tool registration is done via `@mcp.tool()` decorators on async functions.
- **`httpx.AsyncClient`** is used for all outbound HTTP calls, enabling async I/O that is compatible with the async event loop FastMCP runs on.
- **Input validation** is performed in the tool handlers before any HTTP call is made, returning structured tool error responses rather than raising exceptions.
- **Sensitive fields** (`cardNumber`, `cvv`) are masked in all log output.
- **All log output goes to stderr** so that stdout remains clean for MCP protocol messages (a hard requirement of stdio transport).

---

## Architecture

```mermaid
graph TD
    A[MCP Client\nClaude Desktop / Claude AI] -- stdio\nJSON-RPC 2.0 --> B[MCP Server\nserver.py\nFastMCP]
    B -- HTTP GET/POST/PUT/DELETE --> C[Spring Boot Backend\nlocalhost:8080/api/v1/customers]
    B -- logs --> D[stderr]
```

The server process is launched by the MCP client (e.g., Claude Desktop) as a subprocess. Communication between client and server uses stdio transport: the client writes JSON-RPC 2.0 messages to the server's stdin and reads responses from stdout. The server forwards requests to the Spring Boot backend over HTTP and translates the responses into MCP tool results.

**Process lifecycle:**

1. The MCP client spawns `python server.py` (or `uv run server.py`).
2. The server reads `CUSTOMER_API_BASE_URL` from the environment (defaulting to `http://localhost:8080/api/v1/customers`), validates it, and logs a startup message to stderr.
3. FastMCP performs the MCP handshake, advertising the server name, version, and tool list.
4. The server enters its event loop, handling tool invocations as they arrive.
5. Each tool invocation validates inputs, calls the backend via `httpx`, and returns a tool result or tool error.

---

## Components and Interfaces

### `mcp-server/server.py` — Main entry point

This is the only source file. It contains:

- **Server instantiation**: `mcp = FastMCP("customer-onboarding", version="1.0.0")`
- **HTTP client factory**: A shared `httpx.AsyncClient` instance (or per-request client) configured with the base URL.
- **Four tool handlers** decorated with `@mcp.tool()`.
- **Validation helpers** for email, card number, CVV, and customer ID.
- **Logging setup**: Python `logging` module configured to write to `sys.stderr` at DEBUG level.
- **Entry point**: `if __name__ == "__main__": mcp.run(transport="stdio")`

### Tool: `list_customers`

```
Input:  (none)
Output: text/plain — JSON array of CustomerRecord objects, or "No customers found."
Error:  tool error with HTTP status + ApiErrorResponse message, or connectivity error
```

### Tool: `create_customer`

```
Input:  CustomerRequestPayload (required: firstName, lastName, email, phone,
        addressLine1, city, state, postalCode, country, cardNumber, cvv;
        optional: addressLine2)
Output: text/plain — JSON of created CustomerRecord
Error:  validation error | 409 duplicate email | 400 validation | connectivity error
```

### Tool: `update_customer`

```
Input:  id (int, required) + CustomerRequestPayload (same fields as create_customer)
Output: text/plain — JSON of updated CustomerRecord
Error:  validation error | 404 not found | 409 email conflict | 400 validation | connectivity error
```

### Tool: `delete_customer`

```
Input:  id (int, required)
Output: text/plain — "Customer {id} successfully deleted."
Error:  validation error | 404 not found | connectivity error
```

### Validation helpers

| Helper | Rule |
|---|---|
| `validate_email(email)` | Must match `[^@]+@[^@]+\.[^@]+` |
| `validate_card_number(card)` | Must be 13–19 digits (`^\d{13,19}$`) |
| `validate_cvv(cvv)` | Must be exactly 3 digits (`^\d{3}$`) |
| `validate_customer_id(id)` | Must be a positive integer (> 0) |

All helpers raise a `ValueError` with a descriptive message on failure. Tool handlers catch `ValueError` and return a tool error response without making any HTTP call.

### HTTP client module (inline in `server.py`)

A module-level `httpx.AsyncClient` is created at startup with:
- `base_url` set to `CUSTOMER_API_BASE_URL`
- `timeout` of 30 seconds
- `headers`: `{"Content-Type": "application/json", "Accept": "application/json"}`

The client is reused across all tool invocations for connection pooling.

---

## Data Models

### CustomerRequestPayload (MCP tool input)

| Field | Type | Required | Validation |
|---|---|---|---|
| `firstName` | string | yes | non-empty |
| `lastName` | string | yes | non-empty |
| `email` | string | yes | `[^@]+@[^@]+\.[^@]+` |
| `phone` | string | yes | non-empty |
| `addressLine1` | string | yes | non-empty |
| `addressLine2` | string | no | — |
| `city` | string | yes | non-empty |
| `state` | string | yes | non-empty |
| `postalCode` | string | yes | non-empty |
| `country` | string | yes | non-empty |
| `cardNumber` | string | yes | 13–19 digits |
| `cvv` | string | yes | exactly 3 digits |

### CustomerRecord (MCP tool output — mirrors backend response)

| Field | Type |
|---|---|
| `id` | integer |
| `firstName` | string |
| `lastName` | string |
| `email` | string |
| `phone` | string |
| `addressLine1` | string |
| `addressLine2` | string or null |
| `city` | string |
| `state` | string |
| `postalCode` | string |
| `country` | string |
| `cardNumber` | string |
| `cvv` | string |
| `createdAt` | string (ISO 8601) |
| `updatedAt` | string (ISO 8601) |

### ApiErrorResponse (backend error body)

| Field | Type |
|---|---|
| `message` | string |
| `status` | integer |

### MCP Tool Result (success)

```python
[TextContent(type="text", text="<JSON string or confirmation message>")]
```

### MCP Tool Result (error)

```python
[TextContent(type="text", text="<error description>")], isError=True
```

In FastMCP 1.x, tool errors are signalled by raising an `McpError` or by returning a result with `isError=True`. The design uses explicit error returns (not exceptions) for all expected error conditions, and catches unexpected exceptions at the top of each handler.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: list_customers response contains all backend records

*For any* non-empty list of CustomerRecord objects returned by the backend with HTTP 200, the `list_customers` tool SHALL return a text content block whose body is valid JSON that contains every record from the backend response.

**Validates: Requirements 2.3**

---

### Property 2: HTTP error responses are propagated as tool errors

*For any* HTTP error status code (4xx or 5xx) and any ApiErrorResponse message returned by the backend, any tool invocation that triggers that response SHALL return a tool error result whose text contains both the HTTP status code and the error message.

**Validates: Requirements 2.5, 3.6, 3.7, 4.6, 4.7, 4.8, 5.4**

---

### Property 3: create_customer POST body matches tool input

*For any* valid CustomerRequestPayload, invoking `create_customer` SHALL send a POST request to the backend whose JSON body contains exactly the fields provided in the tool input (no fields added or dropped).

**Validates: Requirements 3.4**

---

### Property 4: create_customer and update_customer success response contains the returned record

*For any* CustomerRecord returned by the backend with HTTP 201 (create) or HTTP 200 (update), the corresponding tool SHALL return a text content block whose body is valid JSON that matches the backend-returned record.

**Validates: Requirements 3.5, 4.5**

---

### Property 5: update_customer PUT URL and body match tool input

*For any* positive integer `id` and valid CustomerRequestPayload, invoking `update_customer` SHALL send a PUT request to `{base_url}/{id}` whose JSON body contains exactly the fields provided in the tool input.

**Validates: Requirements 4.4**

---

### Property 6: delete_customer DELETE URL matches tool input id

*For any* positive integer `id`, invoking `delete_customer` SHALL send a DELETE request to `{base_url}/{id}`.

**Validates: Requirements 5.2**

---

### Property 7: delete_customer success confirmation contains the id

*For any* positive integer `id` for which the backend returns HTTP 204, the `delete_customer` tool SHALL return a text content block whose text contains that `id`.

**Validates: Requirements 5.3**

---

### Property 8: Invalid email is rejected before HTTP call

*For any* string that does not match the pattern `[^@]+@[^@]+\.[^@]+`, invoking `create_customer` or `update_customer` with that string as the `email` field SHALL return a tool error response and SHALL NOT make any HTTP request to the backend.

**Validates: Requirements 6.1**

---

### Property 9: Invalid card number is rejected before HTTP call

*For any* string that is not composed of 13–19 digits, invoking `create_customer` or `update_customer` with that string as the `cardNumber` field SHALL return a tool error response and SHALL NOT make any HTTP request to the backend.

**Validates: Requirements 6.2**

---

### Property 10: Invalid CVV is rejected before HTTP call

*For any* string that is not composed of exactly 3 digits, invoking `create_customer` or `update_customer` with that string as the `cvv` field SHALL return a tool error response and SHALL NOT make any HTTP request to the backend.

**Validates: Requirements 6.3**

---

### Property 11: Non-positive customer ID is rejected before HTTP call

*For any* value that is not a positive integer (zero, negative integers, non-integer types), invoking `update_customer` or `delete_customer` with that value as the `id` field SHALL return a tool error response and SHALL NOT make any HTTP request to the backend.

**Validates: Requirements 6.4**

---

### Property 12: Outbound request logs mask sensitive fields

*For any* CustomerRequestPayload with any `cardNumber` and `cvv` values, the DEBUG log line emitted for the outbound HTTP request SHALL NOT contain the actual `cardNumber` or `cvv` values; instead, those fields SHALL appear masked (e.g., `"****"`).

**Validates: Requirements 7.2**

---

### Property 13: Inbound response logs contain status and body

*For any* HTTP response from the backend with any status code and any response body, the DEBUG log line emitted for the inbound response SHALL contain both the HTTP status code and the response body text.

**Validates: Requirements 7.3**

---

## Error Handling

### Validation errors (pre-HTTP)

Validation helpers raise `ValueError`. Tool handlers catch this and return:

```python
return [TextContent(type="text", text=f"Validation error: {e}")], True  # isError=True
```

No HTTP request is made.

### Backend HTTP errors

`httpx` raises `httpx.HTTPStatusError` when `response.raise_for_status()` is called. Tool handlers catch this and attempt to parse the response body as `ApiErrorResponse`. If parsing succeeds, the error message and status code are included in the tool error. If parsing fails, the raw response body is used.

### Connectivity errors

`httpx` raises `httpx.ConnectError` (or `httpx.TimeoutException`) when the backend is unreachable. Tool handlers catch these and return a descriptive connectivity error message.

### Unhandled exceptions

A top-level `try/except Exception` in each tool handler catches any unexpected error, logs the full stack trace to stderr via `logging.exception(...)`, and returns a generic tool error message to the MCP client.

### Error response format

All tool errors follow the same pattern:

```python
return [TextContent(type="text", text="<human-readable error description>")], True
```

The `isError=True` flag signals to the MCP client that the tool invocation failed.

### Startup validation

At startup, the server validates `CUSTOMER_API_BASE_URL` using `urllib.parse.urlparse`. If the scheme is missing or not `http`/`https`, the server logs an error to stderr and calls `sys.exit(1)`.

---

## Testing Strategy

### Dual testing approach

Both unit/example-based tests and property-based tests are used:

- **Unit tests** cover specific examples, edge cases, error conditions, and schema checks.
- **Property-based tests** verify universal properties across many generated inputs.

### Property-based testing library

**[Hypothesis](https://hypothesis.readthedocs.io/)** is used for property-based testing. It is the standard PBT library for Python and integrates well with `pytest`.

Each property test is configured to run a minimum of 100 iterations via `@settings(max_examples=100)`.

Each property test is tagged with a comment referencing the design property:

```python
# Feature: mit-customer-onboarding-mcp, Property 1: list_customers response contains all backend records
```

### Test structure

```
mcp-server/
  tests/
    test_list_customers.py       # Properties 1, 2 (list); smoke/example tests
    test_create_customer.py      # Properties 2, 3, 4, 8, 9, 10; example tests
    test_update_customer.py      # Properties 2, 4, 5, 8, 9, 10, 11; example tests
    test_delete_customer.py      # Properties 6, 7, 11; example tests
    test_validation.py           # Properties 8, 9, 10, 11 (pure unit tests)
    test_logging.py              # Properties 12, 13
    test_startup.py              # Smoke tests: server name, tool list, env var, stderr-only logs
```

### Mocking strategy

All HTTP calls are mocked using `pytest-httpx` (or `unittest.mock` patching `httpx.AsyncClient`). This keeps tests fast, deterministic, and free of external dependencies.

### Hypothesis generators

```python
from hypothesis import given, settings, strategies as st

# Valid CustomerRecord
customer_record_strategy = st.fixed_dictionaries({
    "id": st.integers(min_value=1),
    "firstName": st.text(min_size=1),
    "lastName": st.text(min_size=1),
    "email": st.emails(),
    ...
})

# Invalid email strings
invalid_email_strategy = st.text().filter(
    lambda s: not re.match(r"[^@]+@[^@]+\.[^@]+", s)
)

# Invalid card numbers
invalid_card_strategy = st.text().filter(
    lambda s: not re.match(r"^\d{13,19}$", s)
)

# Invalid CVV strings
invalid_cvv_strategy = st.text().filter(
    lambda s: not re.match(r"^\d{3}$", s)
)

# Non-positive IDs
non_positive_id_strategy = st.one_of(
    st.integers(max_value=0),
    st.floats(),
    st.text()
)
```

### Unit / example tests

- Schema inspection tests verify tool names, required fields, and optional fields.
- Example tests cover: empty list response, 409/404/400 error codes, connectivity errors, unhandled exceptions, startup log message, stderr-only output.

### Test execution

```bash
cd mcp-server
pytest tests/ -v
```
