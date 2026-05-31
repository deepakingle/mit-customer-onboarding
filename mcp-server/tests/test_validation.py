"""
Property-based tests for input validation helpers.
Requirements: 6.1, 6.2, 6.3, 6.4
"""

import re
import pytest
from hypothesis import given, settings, strategies as st

import server


# ---------------------------------------------------------------------------
# Property 8: Invalid email is rejected before HTTP call
# Feature: mit-customer-onboarding-mcp, Property 8
# Validates: Requirements 6.1
# ---------------------------------------------------------------------------

invalid_email_strategy = st.text().filter(
    lambda s: not re.match(r"[^@]+@[^@]+\.[^@]+", s)
)

@given(email=invalid_email_strategy)
@settings(max_examples=100)
def test_invalid_email_raises_value_error(email):
    # Feature: mit-customer-onboarding-mcp, Property 8: Invalid email is rejected before HTTP call
    with pytest.raises(ValueError):
        server.validate_email(email)


# ---------------------------------------------------------------------------
# Property 9: Invalid card number is rejected before HTTP call
# Feature: mit-customer-onboarding-mcp, Property 9
# Validates: Requirements 6.2
# ---------------------------------------------------------------------------

invalid_card_strategy = st.text().filter(
    lambda s: not re.match(r"^\d{13,19}$", s)
)

@given(card=invalid_card_strategy)
@settings(max_examples=100)
def test_invalid_card_number_raises_value_error(card):
    # Feature: mit-customer-onboarding-mcp, Property 9: Invalid card number is rejected before HTTP call
    with pytest.raises(ValueError):
        server.validate_card_number(card)


# ---------------------------------------------------------------------------
# Property 10: Invalid CVV is rejected before HTTP call
# Feature: mit-customer-onboarding-mcp, Property 10
# Validates: Requirements 6.3
# ---------------------------------------------------------------------------

invalid_cvv_strategy = st.text().filter(
    lambda s: not re.match(r"^\d{3}$", s)
)

@given(cvv=invalid_cvv_strategy)
@settings(max_examples=100)
def test_invalid_cvv_raises_value_error(cvv):
    # Feature: mit-customer-onboarding-mcp, Property 10: Invalid CVV is rejected before HTTP call
    with pytest.raises(ValueError):
        server.validate_cvv(cvv)


# ---------------------------------------------------------------------------
# Property 11: Non-positive customer ID is rejected before HTTP call
# Feature: mit-customer-onboarding-mcp, Property 11
# Validates: Requirements 6.4
# ---------------------------------------------------------------------------

non_positive_id_strategy = st.one_of(
    st.integers(max_value=0),
    st.floats(allow_nan=False),
    st.text(),
    st.booleans(),
)

@given(customer_id=non_positive_id_strategy)
@settings(max_examples=100)
def test_non_positive_id_raises_value_error(customer_id):
    # Feature: mit-customer-onboarding-mcp, Property 11: Non-positive customer ID is rejected before HTTP call
    with pytest.raises(ValueError):
        server.validate_customer_id(customer_id)
