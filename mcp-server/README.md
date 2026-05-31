# Customer Onboarding MCP Server

A standalone Python MCP (Model Context Protocol) server that wraps the Spring Boot Customer Onboarding REST API. It exposes four tools — `list_customers`, `create_customer`, `update_customer`, and `delete_customer` — so that Claude AI (or any MCP-compatible client) can perform customer CRUD operations.

## Prerequisites

- Python 3.11 or later
- The Spring Boot Customer Onboarding backend running (default: `http://localhost:8080/api/v1/customers`)

## Installation

### Using pip

```bash
cd mcp-server
pip install -e ".[dev]"
```

### Using uv (recommended)

```bash
cd mcp-server
uv sync
```

This installs both runtime and dev/test dependencies in one step.

## Configuration

The server reads the backend API base URL from the `CUSTOMER_API_BASE_URL` environment variable.

| Variable | Default | Description |
|---|---|---|
| `CUSTOMER_API_BASE_URL` | `http://localhost:8080/api/v1/customers` | Base URL of the Spring Boot Customer Onboarding REST API |

If the variable is not set, the server defaults to `http://localhost:8080/api/v1/customers`.

If the value is set but malformed (missing or invalid scheme), the server logs a descriptive error to stderr and exits with status code 1.

### Setting the variable

**Linux / macOS:**
```bash
export CUSTOMER_API_BASE_URL=http://my-backend-host:8080/api/v1/customers
```

**Windows (PowerShell):**
```powershell
$env:CUSTOMER_API_BASE_URL = "http://my-backend-host:8080/api/v1/customers"
```

## Running the Server

### Using Python directly

```bash
cd mcp-server
python server.py
```

### Using uv

```bash
cd mcp-server
uv run server.py
```

The server communicates over stdio transport. It is normally launched automatically by the MCP client (e.g., Claude Desktop) rather than run manually.

## Running Tests

```bash
cd mcp-server
pytest tests/ -v
```

## Claude Desktop Integration

Add the following snippet to your `claude_desktop_config.json` to register this MCP server with Claude Desktop:

```json
{
  "mcpServers": {
    "customer-onboarding": {
      "command": "python",
      "args": ["/absolute/path/to/mcp-server/server.py"],
      "env": {
        "CUSTOMER_API_BASE_URL": "http://localhost:8080/api/v1/customers"
      }
    }
  }
}
```

If you prefer `uv`:

```json
{
  "mcpServers": {
    "customer-onboarding": {
      "command": "uv",
      "args": ["run", "/absolute/path/to/mcp-server/server.py"],
      "env": {
        "CUSTOMER_API_BASE_URL": "http://localhost:8080/api/v1/customers"
      }
    }
  }
}
```

The `claude_desktop_config.json` file is typically located at:
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

Replace `/absolute/path/to/mcp-server/server.py` with the actual absolute path on your system.

## Tools

| Tool | Description |
|---|---|
| `list_customers` | Retrieve all customer records from the backend |
| `create_customer` | Create a new customer record |
| `update_customer` | Update an existing customer record by ID |
| `delete_customer` | Delete a customer record by ID |

## Logging

All log output is written to **stderr**. Stdout is reserved exclusively for MCP protocol messages. Sensitive fields (`cardNumber`, `cvv`) are masked in all log output.
