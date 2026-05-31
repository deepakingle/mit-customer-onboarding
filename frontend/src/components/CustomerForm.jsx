import React, { useEffect, useState } from 'react';
import { createCustomer, updateCustomer } from '../apiService';
import Notification from './Notification';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
  cardNumber: '',
  cvv: '',
};

function CustomerForm({ customer, onSuccess, onCancel }) {
  const isEditMode = customer !== null && customer !== undefined;

  const [formData, setFormData] = useState({ ...EMPTY_FORM });
  const [fieldErrors, setFieldErrors] = useState({});
  const [topError, setTopError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pre-populate fields in edit mode
  useEffect(() => {
    if (isEditMode) {
      setFormData({
        firstName: customer.firstName || '',
        lastName: customer.lastName || '',
        email: customer.email || '',
        phone: customer.phone || '',
        addressLine1: customer.addressLine1 || '',
        addressLine2: customer.addressLine2 || '',
        city: customer.city || '',
        state: customer.state || '',
        postalCode: customer.postalCode || '',
        country: customer.country || '',
        cardNumber: customer.cardNumber || '',
        cvv: customer.cvv || '',
      });
    } else {
      setFormData({ ...EMPTY_FORM });
    }
    setFieldErrors({});
    setTopError('');
    setSuccessMessage('');
  }, [customer]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setTopError('');
    setSuccessMessage('');

    try {
      if (isEditMode) {
        await updateCustomer(customer.id, formData);
      } else {
        await createCustomer(formData);
      }
      const msg = isEditMode
        ? 'Customer updated successfully.'
        : 'Customer created successfully.';
      setSuccessMessage(msg);
      // Brief delay so the user sees the success notification before navigating away
      setTimeout(() => {
        onSuccess();
      }, 1200);
    } catch (err) {
      if (err && err.status === 400 && err.fieldErrors) {
        // Field-level validation errors
        setFieldErrors(err.fieldErrors);
      } else if (err && (err.status === 409 || err.status === 404)) {
        // Conflict or not-found — top-level error
        setTopError(err.message || 'An error occurred.');
      } else if (err && err.status >= 500) {
        setTopError('Service unavailable, please try again later.');
      } else {
        // Network error or unknown
        setTopError('Service unavailable, please try again later.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const styles = {
    page: {
      padding: '2rem',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      backgroundColor: '#f7fafc',
      minHeight: '100vh',
    },
    container: {
      backgroundColor: '#fff',
      padding: '2rem',
      borderRadius: '0.5rem',
      maxWidth: '700px',
      margin: '0 auto',
      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    },
    title: {
      fontSize: '1.75rem',
      fontWeight: 700,
      color: '#2b6cb0',
      marginTop: 0,
      marginBottom: '1.5rem',
    },
    topError: {
      backgroundColor: '#fff5f5',
      border: '1px solid #fc8181',
      color: '#c53030',
      padding: '0.75rem 1rem',
      borderRadius: '0.375rem',
      marginBottom: '1.25rem',
      fontSize: '0.95rem',
    },
    row: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '1rem',
      marginBottom: '1rem',
    },
    fullRow: {
      marginBottom: '1rem',
    },
    fieldGroup: {
      display: 'flex',
      flexDirection: 'column',
    },
    label: {
      fontWeight: 600,
      color: '#2d3748',
      marginBottom: '0.35rem',
      fontSize: '0.9rem',
    },
    input: {
      width: '100%',
      border: '1px solid #cbd5e0',
      padding: '0.55rem 0.75rem',
      borderRadius: '0.375rem',
      fontSize: '0.95rem',
      color: '#2d3748',
      outline: 'none',
      boxSizing: 'border-box',
      transition: 'border-color 0.15s',
    },
    inputError: {
      width: '100%',
      border: '1px solid #fc8181',
      padding: '0.55rem 0.75rem',
      borderRadius: '0.375rem',
      fontSize: '0.95rem',
      color: '#2d3748',
      outline: 'none',
      boxSizing: 'border-box',
    },
    fieldError: {
      color: '#e53e3e',
      fontSize: '0.8rem',
      marginTop: '0.25rem',
    },
    buttonRow: {
      display: 'flex',
      gap: '0.75rem',
      marginTop: '1.5rem',
    },
    submitButton: {
      backgroundColor: '#3182ce',
      color: '#fff',
      border: 'none',
      padding: '0.65rem 1.5rem',
      borderRadius: '0.375rem',
      fontSize: '0.95rem',
      fontWeight: 600,
      cursor: 'pointer',
      opacity: submitting ? 0.7 : 1,
    },
    cancelButton: {
      backgroundColor: '#718096',
      color: '#fff',
      border: 'none',
      padding: '0.65rem 1.5rem',
      borderRadius: '0.375rem',
      fontSize: '0.95rem',
      fontWeight: 600,
      cursor: 'pointer',
    },
    sectionDivider: {
      borderTop: '1px solid #e2e8f0',
      margin: '1.25rem 0',
    },
    sectionLabel: {
      fontSize: '0.85rem',
      fontWeight: 700,
      color: '#718096',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      marginBottom: '0.75rem',
    },
  };

  const renderField = (name, label, type = 'text', placeholder = '') => {
    const hasError = !!fieldErrors[name];
    return (
      <div style={styles.fieldGroup}>
        <label htmlFor={name} style={styles.label}>
          {label}
        </label>
        <input
          id={name}
          name={name}
          type={type}
          value={formData[name]}
          onChange={handleChange}
          placeholder={placeholder}
          style={hasError ? styles.inputError : styles.input}
          aria-describedby={hasError ? `${name}-error` : undefined}
          aria-invalid={hasError ? 'true' : 'false'}
        />
        {hasError && (
          <span id={`${name}-error`} style={styles.fieldError} role="alert">
            {fieldErrors[name]}
          </span>
        )}
      </div>
    );
  };

  return (
    <div style={styles.page}>
      {successMessage && (
        <Notification
          key={successMessage}
          message={successMessage}
          type="success"
        />
      )}

      <div style={styles.container}>
        <h1 style={styles.title}>
          {isEditMode ? 'Edit Customer' : 'Add Customer'}
        </h1>

        {topError && (
          <div role="alert" style={styles.topError}>
            {topError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Personal Information */}
          <p style={styles.sectionLabel}>Personal Information</p>
          <div style={styles.row}>
            {renderField('firstName', 'First Name')}
            {renderField('lastName', 'Last Name')}
          </div>
          <div style={styles.row}>
            {renderField('email', 'Email', 'email')}
            {renderField('phone', 'Phone')}
          </div>

          <hr style={styles.sectionDivider} />

          {/* Address */}
          <p style={styles.sectionLabel}>Address</p>
          <div style={styles.fullRow}>
            {renderField('addressLine1', 'Address Line 1')}
          </div>
          <div style={styles.fullRow}>
            {renderField('addressLine2', 'Address Line 2 (optional)')}
          </div>
          <div style={styles.row}>
            {renderField('city', 'City')}
            {renderField('state', 'State')}
          </div>
          <div style={styles.row}>
            {renderField('postalCode', 'Postal Code')}
            {renderField('country', 'Country')}
          </div>

          <hr style={styles.sectionDivider} />

          {/* Payment */}
          <p style={styles.sectionLabel}>Payment Card</p>
          <div style={styles.row}>
            {renderField('cardNumber', 'Card Number', 'text', '13–19 digits')}
            {renderField('cvv', 'CVV', 'text', '3 digits')}
          </div>

          <div style={styles.buttonRow}>
            <button
              type="submit"
              style={styles.submitButton}
              disabled={submitting}
            >
              {submitting
                ? 'Saving…'
                : isEditMode
                ? 'Update Customer'
                : 'Add Customer'}
            </button>
            <button
              type="button"
              style={styles.cancelButton}
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CustomerForm;
