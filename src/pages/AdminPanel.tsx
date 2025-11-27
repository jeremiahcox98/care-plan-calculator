import { useEffect, useState } from 'react';
import '../App.css';
import './AdminPanel.css';

interface Service {
  id: string;
  name: string;
  defaultPrice: number;
  covered: boolean;
}

function AdminPanel() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Service>>({});

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const serviceList = await window.electronAPI.getServices();
      setServices(serviceList);
    } catch (error) {
      console.error('Error loading services:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (service: Service) => {
    setEditingId(service.id);
    setEditForm({
      name: service.name,
      defaultPrice: service.defaultPrice,
      covered: service.covered,
    });
  };

  const handleSave = async (id: string) => {
    try {
      await window.electronAPI.updateService(id, editForm);
      setEditingId(null);
      setEditForm({});
      loadServices();
    } catch (error) {
      console.error('Error updating service:', error);
      alert('Failed to update service');
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({});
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
          <h2>Service Configuration</h2>
          <p style={{ color: 'var(--text-muted)' }}>Manage service prices and coverage settings</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading...</div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Service Name</th>
                <th>Default Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  {editingId === service.id ? (
                    <>
                      <td>
                        <input
                          type="text"
                          value={editForm.name || ''}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          style={{ width: '100%' }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editForm.defaultPrice || ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              defaultPrice: e.target.value ? parseFloat(e.target.value) : 0,
                            })
                          }
                          style={{ width: '100px' }}
                        />
                      </td>
                      <td>
                        <div className="checkbox-group">
                          <input
                            type="checkbox"
                            id={`covered-${service.id}`}
                            checked={editForm.covered ?? false}
                            onChange={(e) => setEditForm({ ...editForm, covered: e.target.checked })}
                          />
                          <label htmlFor={`covered-${service.id}`} style={{ marginBottom: 0, marginLeft: '0.5rem' }}>Covered</label>
                        </div>
                      </td>
                      <td>
                        <button
                          className="btn btn-success"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', marginRight: '0.5rem' }}
                          onClick={() => handleSave(service.id)}
                        >
                          Save
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          onClick={handleCancel}
                        >
                          Cancel
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <div style={{ fontWeight: 600 }}>{service.name}</div>
                      </td>
                      <td>{formatCurrency(service.defaultPrice)}</td>
                      <td>
                        <span className={`badge ${service.covered ? 'badge-success' : 'badge-danger'}`}>
                          {service.covered ? 'Covered' : 'Not Covered'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-primary"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          onClick={() => handleEdit(service)}
                        >
                          Edit
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;
