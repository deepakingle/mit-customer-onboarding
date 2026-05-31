import React, { useState } from 'react';
import CustomerList from './components/CustomerList';
import CustomerForm from './components/CustomerForm';

// View states: 'list' | 'add' | 'edit'
function App() {
  const [view, setView] = useState('list');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const handleAddCustomer = () => {
    setSelectedCustomer(null);
    setView('add');
  };

  const handleEditCustomer = (customer) => {
    setSelectedCustomer(customer);
    setView('edit');
  };

  const handleSuccess = () => {
    setSelectedCustomer(null);
    setView('list');
  };

  const handleCancel = () => {
    setSelectedCustomer(null);
    setView('list');
  };

  const styles = {
    app: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#f7fafc',
    },
    navbar: {
      backgroundColor: '#2b6cb0',
      color: '#fff',
      padding: '0 2rem',
      height: '3.5rem',
      display: 'flex',
      alignItems: 'center',
      boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    },
    navTitle: {
      fontSize: '1.2rem',
      fontWeight: 700,
      letterSpacing: '0.02em',
      margin: 0,
      color: '#fff',
    },
    main: {
      flex: 1,
      width: '100%',
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '0',
      boxSizing: 'border-box',
    },
  };

  return (
    <div style={styles.app}>
      {/* Top navigation bar */}
      <nav style={styles.navbar} aria-label="Main navigation">
        <h1 style={styles.navTitle}>MIT Customer Onboarding</h1>
      </nav>

      {/* Main content area */}
      <main style={styles.main}>
        {view === 'list' && (
          <CustomerList
            onAddCustomer={handleAddCustomer}
            onEditCustomer={handleEditCustomer}
          />
        )}
        {(view === 'add' || view === 'edit') && (
          <CustomerForm
            customer={view === 'edit' ? selectedCustomer : null}
            onSuccess={handleSuccess}
            onCancel={handleCancel}
          />
        )}
      </main>
    </div>
  );
}

export default App;
