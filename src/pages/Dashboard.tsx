import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css'; // Ensure global styles are applied
import './Dashboard.css';

interface CarePlan {
  id: string;
  patient: {
    id: string;
    name: string;
    hasInsurance: boolean;
  };
  totalCost: number;
  monthlyPayment: number;
  oneTimePayment: number;
  pdfPath?: string | null;
  createdAt: string;
}

function Dashboard() {
  const [carePlans, setCarePlans] = useState<CarePlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCarePlans();
  }, []);

  const loadCarePlans = async () => {
    try {
      const plans = await window.electronAPI.getCarePlans();
      setCarePlans(plans);
    } catch (error) {
      console.error('Error loading care plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this care plan?')) {
      try {
        await window.electronAPI.deleteCarePlan(id);
        loadCarePlans();
      } catch (error) {
        console.error('Error deleting care plan:', error);
        alert('Failed to delete care plan');
      }
    }
  };

  const handleOpenPDF = async (pdfPath: string | null | undefined) => {
    if (!pdfPath) {
      alert('PDF not found for this care plan');
      return;
    }
    try {
      const result = await window.electronAPI.openPDF(pdfPath);
      if (!result.success) {
        alert('Failed to open PDF. It may have been moved or deleted.');
      }
    } catch (error) {
      console.error('Error opening PDF:', error);
      alert('Failed to open PDF');
    }
  };

  const handleShowPDFInFolder = async (pdfPath: string | null | undefined) => {
    if (!pdfPath) {
      alert('PDF not found for this care plan');
      return;
    }
    try {
      await window.electronAPI.showPDFInFolder(pdfPath);
    } catch (error) {
      console.error('Error showing PDF in folder:', error);
      alert('Failed to show PDF in folder');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h2>Dashboard</h2>
          <p style={{ color: 'var(--text-muted)' }}>Manage patient care plans</p>
        </div>
        <Link to="/wizard" className="btn btn-primary">
          <span style={{ fontSize: '1.2rem', marginRight: '0.5rem' }}>+</span> New Care Plan
        </Link>
      </div>

      {loading ? (
        <div className="empty-state">Loading...</div>
      ) : carePlans.length === 0 ? (
        <div className="card empty-state">
          <h3>No care plans yet</h3>
          <p>Create your first care plan to get started.</p>
          <Link to="/wizard" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Create Care Plan
          </Link>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>Insurance</th>
                <th>Total Cost</th>
                <th>Monthly</th>
                <th>Created</th>
                <th>PDF</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {carePlans.map((plan) => (
                <tr key={plan.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{plan.patient.name}</div>
                  </td>
                  <td>
                    <span className={`badge ${plan.patient.hasInsurance ? 'badge-success' : 'badge-danger'}`}>
                      {plan.patient.hasInsurance ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td>{formatCurrency(plan.totalCost)}</td>
                  <td>{formatCurrency(plan.monthlyPayment)}</td>
                  <td>{formatDate(plan.createdAt)}</td>
                  <td>
                    {plan.pdfPath ? (
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          onClick={() => handleOpenPDF(plan.pdfPath)}
                          title="Open PDF"
                        >
                          Open
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          onClick={() => handleShowPDFInFolder(plan.pdfPath)}
                          title="Show in folder"
                        >
                          Folder
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: '#999', fontSize: '0.875rem' }}>No PDF</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <Link
                        to={`/care-plan/${plan.id}`}
                        className="btn btn-primary"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', textDecoration: 'none' }}
                      >
                        View
                      </Link>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() => handleDelete(plan.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
