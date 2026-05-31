"""
server.py — Customer Onboarding MCP Server

This module implements a standalone MCP (Model Context Protocol) server that
wraps the Spring Boot Customer Onboarding REST API. It exposes four tools:

  - list_customers    : Retrieve all customer records
  - create_customer   : Create a new customer record
  - update_customer   : Update an existing customer record by ID
  - delete_customer   : Delete a customer record by ID

The server communicates with the MCP client over stdio transport (stdout is
reserved exclusively for MCP protocol messages). All log output is written to
stderr. Sensitive fields (cardNumber, cvv) are masked in all log output.

Usage:
    python server.py
    uv run server.py
"""

import json
import logging
import os
import re
import sys
import urllib.parse

import httpx
from mcp.server.fastmcp import FastMCP
from mcp.server.fastmcp.tools.base import ToolError

# ---------------------------------------------------------------------------
# Logging setup (Requirements: 7.4)
# All output goes to stderr; stdout is reserved for MCP protocol messages.
# ---------------------------------------------------------------------------

logger = logging.getLogger("customer-onboarding")

_handler = logging.StreamHandler(sys.stderr)
_handler.setLevel(logging.DEBUG)
_handler.setFormatter(
    logging.Formatter("%(asctime)s %(name)s %(levelname)s %(message)s")
)

logging.basicConfig(
    level=logging.DEBUG,
    handlers=[_handler],
)

# ---------------------------------------------------------------------------
# Read and validate CUSTOMER_API_BASE_URL (Requirements: 1.3, 1.5, 7.5)
# ---------------------------------------------------------------------------

_DEFAULT_BASE_URL = "http://localhost:8080/api/v1/customers"
base_url = os.environ.get("CUSTOMER_API_BASE_URL", _DEFAULT_BASE_URL)

_parsed = urllib.parse.urlparse(base_url)
if _parsed.scheme not in ("http", "https") or not _parsed.netloc:
    logger.error(
        "Invalid CUSTOMER_API_BASE_URL: %s — scheme must be http or https",
        base_url,
    )
    sys.exit(1)

BASE_URL = base_url

logger.info(
    "customer-onboarding MCP server v1.0.0 starting — backend URL: %s",
    BASE_URL,
)

# ---------------------------------------------------------------------------
# Validation helpers (Requirements: 6.1, 6.2, 6.3, 6.4)
# ---------------------------------------------------------------------------


def validate_email(email: str) -> None:
    """Raise ValueError if email does not match [^@]+@[^@]+\\.[^@]+"""
    if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
        raise ValueError(f"Invalid email format: {email!r}")


def validate_card_number(card_number: str) -> None:
    """Raise ValueError if card_number is not 13–19 digits."""
    if not re.match(r"^\d{13,19}$", card_number):
        raise ValueError(
            f"Invalid card number: must be 13–19 digits, got {card_number!r}"
        )


def validate_cvv(cvv: str) -> None:
    """Raise ValueError if cvv is not exactly 3 digits."""
    if not re.match(r"^\d{3}$", cvv):
        raise ValueError(f"Invalid CVV: must be exactly 3 digits, got {cvv!r}")


def validate_customer_id(customer_id: int) -> None:
    """Raise ValueError if customer_id is not a positive integer."""
    if (
        not isinstance(customer_id, int)
        or isinstance(customer_id, bool)
        or customer_id <= 0
    ):
        raise ValueError(
            f"Invalid customer ID: must be a positive integer, got {customer_id!r}"
        )


# ---------------------------------------------------------------------------
# MCP server instantiation (Requirements: 1.1, 1.2)
# ---------------------------------------------------------------------------

mcp = FastMCP("customer-onboarding")

# ---------------------------------------------------------------------------
# Shared HTTP client (Requirements: 1.3)
# ---------------------------------------------------------------------------

http_client = httpx.AsyncClient(
    base_url=BASE_URL,
    timeout=30.0,
    headers={
        "Content-Type": "application/json",
        "Accept": "application/json",
    },
)


# ---------------------------------------------------------------------------
# Request / response logging helpers (Requirements: 7.2, 7.3)
# ---------------------------------------------------------------------------


def _log_request(method: str, url: str, body: dict | None = None) -> None:
    """Log outbound HTTP request at DEBUG level, masking sensitive fields."""
    if body is not None:
        masked = dict(body)
        if "cardNumber" in masked:
            masked["cardNumber"] = "****"
        if "cvv" in masked:
            masked["cvv"] = "****"
        logger.debug("→ %s %s body=%s", method, url, masked)
    else:
        logger.debug("→ %s %s", method, url)


def _log_response(status_code: int, body: str) -> None:
    """Log inbound HTTP response at DEBUG level."""
    logger.debug("← %d %s", status_code, body)


def _parse_error_message(response: httpx.Response) -> str:
    """Extract the error message from an ApiErrorResponse body, or fall back to raw text."""
    try:
        err = response.json()
        return err.get("message", response.text)
    except Exception:
        return response.text


# ---------------------------------------------------------------------------
# Tool: list_customers (Requirements: 2.1–2.6, 7.1)
# ---------------------------------------------------------------------------


@mcp.tool()
async def list_customers() -> str:
    """Retrieve all customer records from the backend API."""
    url = "/"
    try:
        _log_request("GET", url)
        response = await http_client.get(url)
        _log_response(response.status_code, response.text)

        if response.status_code == 200:
            data = response.json()
            if not data:
                return "No customers found."
            return json.dumps(data, indent=2)

        raise ToolError(
            f"Backend error {response.status_code}: {_parse_error_message(response)}"
        )

    except ToolError:
        raise
    except httpx.ConnectError as exc:
        raise ToolError(f"Cannot connect to backend at {BASE_URL}: {exc}")
    except httpx.TimeoutException as exc:
        raise ToolError(f"Request to backend timed out: {exc}")
    except Exception as exc:
        logger.exception("Unhandled error in list_customers")
        raise ToolError(f"Unexpected error: {exc}")


# ---------------------------------------------------------------------------
# Tool: create_customer (Requirements: 3.1–3.8, 6.1–6.3, 7.1)
# ---------------------------------------------------------------------------


@mcp.tool()
async def create_customer(
    firstName: str,
    lastName: str,
    email: str,
    phone: str,
    addressLine1: str,
    city: str,
    state: str,
    postalCode: str,
    country: str,
    cardNumber: str,
    cvv: str,
    addressLine2: str = "",
) -> str:
    """Create a new customer record in the backend API."""
    try:
        # Input validation before any HTTP call (Requirements: 6.1, 6.2, 6.3)
        validate_email(email)
        validate_card_number(cardNumber)
        validate_cvv(cvv)
    except ValueError as exc:
        raise ToolError(str(exc))

    payload = {
        "firstName": firstName,
        "lastName": lastName,
        "email": email,
        "phone": phone,
        "addressLine1": addressLine1,
        "addressLine2": addressLine2,
        "city": city,
        "state": state,
        "postalCode": postalCode,
        "country": country,
        "cardNumber": cardNumber,
        "cvv": cvv,
    }

    url = "/"
    try:
        _log_request("POST", url, payload)
        response = await http_client.post(url, json=payload)
        _log_response(response.status_code, response.text)

        if response.status_code == 201:
            return json.dumps(response.json(), indent=2)

        if response.status_code == 409:
            raise ToolError(
                f"A customer with email {email!r} already exists."
            )

        if response.status_code == 400:
            raise ToolError(
                f"Validation error: {_parse_error_message(response)}"
            )

        raise ToolError(
            f"Backend error {response.status_code}: {_parse_error_message(response)}"
        )

    except ToolError:
        raise
    except httpx.ConnectError as exc:
        raise ToolError(f"Cannot connect to backend at {BASE_URL}: {exc}")
    except httpx.TimeoutException as exc:
        raise ToolError(f"Request to backend timed out: {exc}")
    except Exception as exc:
        logger.exception("Unhandled error in create_customer")
        raise ToolError(f"Unexpected error: {exc}")


# ---------------------------------------------------------------------------
# Tool: update_customer (Requirements: 4.1–4.9, 6.1–6.4, 7.1)
# ---------------------------------------------------------------------------


@mcp.tool()
async def update_customer(
    id: int,
    firstName: str,
    lastName: str,
    email: str,
    phone: str,
    addressLine1: str,
    city: str,
    state: str,
    postalCode: str,
    country: str,
    cardNumber: str,
    cvv: str,
    addressLine2: str = "",
) -> str:
    """Update an existing customer record by ID."""
    try:
        # Input validation before any HTTP call (Requirements: 6.1–6.4)
        validate_customer_id(id)
        validate_email(email)
        validate_card_number(cardNumber)
        validate_cvv(cvv)
    except ValueError as exc:
        raise ToolError(str(exc))

    payload = {
        "firstName": firstName,
        "lastName": lastName,
        "email": email,
        "phone": phone,
        "addressLine1": addressLine1,
        "addressLine2": addressLine2,
        "city": city,
        "state": state,
        "postalCode": postalCode,
        "country": country,
        "cardNumber": cardNumber,
        "cvv": cvv,
    }

    url = f"/{id}"
    try:
        _log_request("PUT", url, payload)
        response = await http_client.put(url, json=payload)
        _log_response(response.status_code, response.text)

        if response.status_code == 200:
            return json.dumps(response.json(), indent=2)

        if response.status_code == 404:
            raise ToolError(f"No customer found with ID {id}.")

        if response.status_code == 409:
            raise ToolError(
                f"The email {email!r} is already in use by another customer."
            )

        if response.status_code == 400:
            raise ToolError(
                f"Validation error: {_parse_error_message(response)}"
            )

        raise ToolError(
            f"Backend error {response.status_code}: {_parse_error_message(response)}"
        )

    except ToolError:
        raise
    except httpx.ConnectError as exc:
        raise ToolError(f"Cannot connect to backend at {BASE_URL}: {exc}")
    except httpx.TimeoutException as exc:
        raise ToolError(f"Request to backend timed out: {exc}")
    except Exception as exc:
        logger.exception("Unhandled error in update_customer")
        raise ToolError(f"Unexpected error: {exc}")


# ---------------------------------------------------------------------------
# Tool: delete_customer (Requirements: 5.1–5.5, 6.4, 7.1)
# ---------------------------------------------------------------------------


@mcp.tool()
async def delete_customer(id: int) -> str:
    """Delete a customer record by ID."""
    try:
        # Input validation before any HTTP call (Requirement: 6.4)
        validate_customer_id(id)
    except ValueError as exc:
        raise ToolError(str(exc))

    url = f"/{id}"
    try:
        _log_request("DELETE", url)
        response = await http_client.delete(url)
        _log_response(response.status_code, response.text)

        if response.status_code == 204:
            return f"Customer {id} successfully deleted."

        if response.status_code == 404:
            raise ToolError(f"No customer found with ID {id}.")

        raise ToolError(
            f"Backend error {response.status_code}: {_parse_error_message(response)}"
        )

    except ToolError:
        raise
    except httpx.ConnectError as exc:
        raise ToolError(f"Cannot connect to backend at {BASE_URL}: {exc}")
    except httpx.TimeoutException as exc:
        raise ToolError(f"Request to backend timed out: {exc}")
    except Exception as exc:
        logger.exception("Unhandled error in delete_customer")
        raise ToolError(f"Unexpected error: {exc}")


# ---------------------------------------------------------------------------
# Entry point (Requirements: 1.4, 8.4, 8.5)
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    mcp.run(transport="stdio")
