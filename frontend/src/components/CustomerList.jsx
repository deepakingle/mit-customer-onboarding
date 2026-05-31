import React, { useEffect, useState } from 'react';
import { getCustomers, deleteCustomer } from '../apiService';
import Notification from './Notification';

function CustomerList({ onAddCustomer, onEditCustomer }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const data = await getCustomers();
      setCustomers(data);
    } catch (err) {
      const message =
        err && err.message ? err.message : 'Failed to load customers.';
      setNotification({ message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this customer?'
    );
    if (!confirmed) return;

    try {
      await deleteCustomer(id);
      setNotification({ message: 'Customer deleted successfully.', type: 'success' });
      await fetchCustomers();
    } catch (err) {
      const message =
        err && err.message ? err.message : 'Failed to delete customer.';
      setNotification({ message, type: 'error' });
    }
  };

  const styles = {
    container: {
      padding: '2rem',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      backgroundColor: '#f7fafc',
      minHeight: '100vh',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '1.5rem',
    },
    title: {
      fontSize: '1.75rem',
      fontWeight: 700,
      color: '#2b6cb0',
      margin: 0,
    },
    addButton: {
      backgroundColor: '#38a169',
      color: '#fff',
      border: 'none',
      padding: '0.6rem 1.25rem',
      borderRadius: '0.375rem',
      fontSize: '0.95rem',
      fontWeight: 600,
      cursor: 'pointer',
    },
    tableWrapper: {
      overflowX: 'auto',
      borderRadius: '0.5rem',
      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      backgroundColor: '#fff',
    },
    th: {
      backgroundColor: '#2b6cb0',
      color: '#fff',
      padding: '0.75rem 1rem',
      textAlign: 'left',
      fontWeight: 600,
      fontSize: '0.9rem',
      whiteSpace: 'nowrap',
    },
    tdEven: {
      padding: '0.7rem 1rem',
      borderBottom: '1px solid #e2e8f0',
      fontSize: '0.9rem',
      color: '#2d3748',
      backgroundColor: '#ebf8ff',
    },
    tdOdd: {
      padding: '0.7rem 1rem',
      borderBottom: '1px solid #e2e8f0',
      fontSize: '0.9rem',
      color: '#2d3748',
      backgroundColor: '#fff',
    },
    editButton: {
      backgroundColor: '#3182ce',
      color: '#fff',
      border: 'none',
      padding: '0.35rem 0.85rem',
      borderRadius: '0.3rem',
      fontSize: '0.85rem',
      fontWeight: 500,
      cursor: 'pointer',
      marginRight: '0.5rem',
    },
    deleteButton: {
      backgroundColor: '#e53e3e',
      color: '#fff',
      border: 'none',
      padding: '0.35rem 0.85rem',
      borderRadius: '0.3rem',
      fontSize: '0.85rem',
      fontWeight: 500,
      cursor: 'pointer',
    },
    emptyMessage: {
      textAlign: 'center',
      padding: '2rem',
      color: '#718096',
      fontSize: '1rem',
    },
    loadingMessage: {
      textAlign: 'center',
      padding: '2rem',
      color: '#4a5568',
      fontSize: '1rem',
    },
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'city', label: 'City' },
    { key: 'country', label: 'Country' },
    { key: 'actions', label: 'Actions' },
  ];

  return (
    <div style={styles.container}>
      {notification && (
        <Notification
          key={notification.message + notification.type + Date.now()}
          message={notification.message}
          type={notification.type}
        />
      )}

      <div style={styles.header}>
        <h1 style={styles.title}>Customer List</h1>
        <button style={styles.addButton} onClick={onAddCustomer}>
          + Add Customer
        </button>
      </div>

      {loading ? (
        <p style={styles.loadingMessage}>Loading customers…</p>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} style={styles.th}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} style={styles.emptyMessage}>
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((customer, index) => {
                  const tdStyle = index % 2 === 0 ? styles.tdOdd : styles.tdEven;
                  return (
                    <tr key={customer.id}>
                      <td style={tdStyle}>{customer.id}</td>
                      <td style={tdStyle}>{customer.firstName}</td>
                      <td style={tdStyle}>{customer.lastName}</td>
                      <td style={tdStyle}>{customer.email}</td>
                      <td style={tdStyle}>{customer.phone}</td>
                      <td style={tdStyle}>{customer.city}</td>
                      <td style={tdStyle}>{customer.country}</td>
                      <td style={tdStyle}>
                        <button
                          style={styles.editButton}
                          onClick={() => onEditCustomer(customer)}
                        >
                          Edit
                        </button>
                        <button
                          style={styles.deleteButton}
                          onClick={() => handleDelete(customer.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CustomerList;
