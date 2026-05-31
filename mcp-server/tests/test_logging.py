"""
Property-based tests for request/response logging helpers.
Requirements: 7.2, 7.3
"""

import logging
import re

import pytest
from hypothesis import given, settings, strategies as st

import server


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _capture_log_messages(func, *args, **kwargs):
    """Call func(*args, **kwargs) and return all raw log message strings
    (record.getMessage()) emitted by the 'customer-onboarding' logger."""
    messages = []

    class _Capture(logging.Handler):
        def emit(self, record):
            messages.append(record.getMessage())

    capture_handler = _Capture()
    capture_handler.setLevel(logging.DEBUG)
    named_logger = logging.getLogger("customer-onboarding")
    # Ensure the logger itself passes DEBUG records through
    original_level = named_logger.level
    named_logger.setLevel(logging.DEBUG)
    named_logger.addHandler(capture_handler)
    try:
        func(*args, **kwargs)
    finally:
        named_logger.removeHandler(capture_handler)
        named_logger.setLevel(original_level)
    return messages


# ---------------------------------------------------------------------------
# Property 12: Outbound request logs mask sensitive fields
# Feature: mit-customer-onboarding-mcp, Property 12
# Validates: Requirements 7.2
# ---------------------------------------------------------------------------

# Strategy: generate arbitrary card numbers and CVVs (any string, min_size=1
# so they are non-empty and distinguishable from the mask "****")
card_cvv_strategy = st.fixed_dictionaries({
    "cardNumber": st.text(min_size=1).filter(lambda s: s != "****"),
    "cvv": st.text(min_size=1).filter(lambda s: s != "****"),
    "firstName": st.text(min_size=1),
})


@given(payload=card_cvv_strategy)
@settings(max_examples=100)
def test_request_log_masks_sensitive_fields(payload):
    # Feature: mit-customer-onboarding-mcp, Property 12: Outbound request logs mask sensitive fields
    messages = _capture_log_messages(server._log_request, "POST", "http://example.com/", payload)
    assert len(messages) >= 1
    combined = " ".join(messages)

    # The masked placeholder must appear (masking happened)
    assert "****" in combined

    # Reconstruct what the masked body dict looks like in the log.
    # We verify by checking the log contains 'cardNumber': '****' and 'cvv': '****'
    # rather than the original values.
    assert "'cardNumber': '****'" in combined
    assert "'cvv': '****'" in combined


# ---------------------------------------------------------------------------
# Property 13: Inbound response logs contain status and body
# Feature: mit-customer-onboarding-mcp, Property 13
# Validates: Requirements 7.3
# ---------------------------------------------------------------------------

@given(
    status_code=st.integers(min_value=100, max_value=599),
    body=st.text(),
)
@settings(max_examples=100)
def test_response_log_contains_status_and_body(status_code, body):
    # Feature: mit-customer-onboarding-mcp, Property 13: Inbound response logs contain status and body
    messages = _capture_log_messages(server._log_response, status_code, body)
    assert len(messages) >= 1
    combined = " ".join(messages)
    assert str(status_code) in combined
    assert body in combined
