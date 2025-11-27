import { useEffect, useState } from 'react';
import '../App.css';
import './InsuranceContracts.css';

interface Service {
  id: string;
  name: string;
  defaultPrice: number;
}

interface InsuranceContractService {
  id: string;
  serviceId: string;
  covered: boolean;
  service: Service;
}

interface InsuranceContract {
  id: string;
  name: string;
  perDiemCap?: number | null;
  coinsurancePct?: number | null;
  copayAmount?: number | null;
  deductibleEnabled: boolean;
  services: InsuranceContractService[];
}

function InsuranceContracts() {
  const [contracts, setContracts] = useState<InsuranceContract[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState<Partial<InsuranceContract>>({
    name: '',
    perDiemCap: undefined,
    coinsurancePct: undefined,
    copayAmount: undefined,
    deductibleEnabled: false,
  });
  const [selectedServices, setSelectedServices] = useState<Map<string, boolean>>(new Map());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [contractsList, servicesList] = await Promise.all([
        window.electronAPI.getInsuranceContracts(),
        window.electronAPI.getServices(),
      ]);
      setContracts(contractsList);
      setServices(servicesList);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (contract: InsuranceContract) => {
    setEditingId(contract.id);
    setFormData({
      name: contract.name,
      perDiemCap: contract.perDiemCap || undefined,
      coinsurancePct: contract.coinsurancePct || undefined,
      copayAmount: contract.copayAmount || undefined,
      deductibleEnabled: contract.deductibleEnabled,
    });
    
    // Map existing service coverage
    const serviceMap = new Map<string, boolean>();
    contract.services.forEach(cs => {
      serviceMap.set(cs.serviceId, cs.covered);
    });
    setSelectedServices(serviceMap);
    setShowCreateForm(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({
      name: '',
      perDiemCap: undefined,
      coinsurancePct: undefined,
      copayAmount: undefined,
      deductibleEnabled: false,
    });
    setSelectedServices(new Map());
    setShowCreateForm(true);
  };

  const handleSave = async () => {
    try {
      const servicesData = Array.from(selectedServices.entries()).map(([serviceId, covered]) => ({
        serviceId,
        covered,
      }));

      if (editingId) {
        await window.electronAPI.updateInsuranceContract(editingId, {
          ...formData,
          services: servicesData,
        });
      } else {
        await window.electronAPI.createInsuranceContract({
          ...formData,
          services: servicesData,
        });
      }

      setShowCreateForm(false);
      setEditingId(null);
      loadData();
    } catch (error) {
      console.error('Error saving contract:', error);
      alert('Failed to save insurance contract');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this insurance contract?')) {
      try {
        await window.electronAPI.deleteInsuranceContract(id);
        loadData();
      } catch (error) {
        console.error('Error deleting contract:', error);
        alert('Failed to delete insurance contract');
      }
    }
  };

  const toggleServiceCoverage = (serviceId: string) => {
    const newMap = new Map(selectedServices);
    newMap.set(serviceId, !newMap.get(serviceId));
    setSelectedServices(newMap);
  };

  if (loading) {
    return <div className="empty-state">Loading...</div>;
  }

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h2>Insurance Contracts</h2>
          <p style={{ color: 'var(--text-muted)' }}>Configure insurance contract rules and coverage</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreate}>
          + New Contract
        </button>
      </div>

      {showCreateForm && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>{editingId ? 'Edit' : 'Create'} Insurance Contract</h3>
          
          <div className="form-group">
            <label>Contract Name *</label>
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., BlueCross, Medicare"
            />
          </div>

          <div className="form-group">
            <label>Per Diem Cap ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.perDiemCap || ''}
              onChange={(e) => setFormData({ ...formData, perDiemCap: e.target.value ? parseFloat(e.target.value) : undefined })}
              placeholder="e.g., 60.00"
            />
            <small style={{ color: 'var(--text-muted)' }}>Maximum covered amount per visit day</small>
          </div>

          <div className="form-group">
            <label>Coinsurance % (Patient Responsibility)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={formData.coinsurancePct ? (formData.coinsurancePct * 100) : ''}
              onChange={(e) => setFormData({ ...formData, coinsurancePct: e.target.value ? parseFloat(e.target.value) / 100 : undefined })}
              placeholder="e.g., 20 for 20%"
            />
            <small style={{ color: 'var(--text-muted)' }}>Percentage patient pays after deductible (0-100)</small>
          </div>

          <div className="form-group">
            <label>Copay Amount ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.copayAmount || ''}
              onChange={(e) => setFormData({ ...formData, copayAmount: e.target.value ? parseFloat(e.target.value) : undefined })}
              placeholder="e.g., 25.00"
            />
            <small style={{ color: 'var(--text-muted)' }}>Flat copay per visit (leave empty if using coinsurance)</small>
          </div>

          <div className="form-group">
            <div className="checkbox-group">
              <input
                type="checkbox"
                id="deductible-enabled"
                checked={formData.deductibleEnabled || false}
                onChange={(e) => setFormData({ ...formData, deductibleEnabled: e.target.checked })}
              />
              <label htmlFor="deductible-enabled">Enable Deductible & OOP Max Tracking</label>
            </div>
            <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '0.5rem' }}>
              When enabled, patients will be prompted to enter their personal deductible and OOP max values when creating a care plan. 
              These values are patient-specific, not contract-wide.
            </small>
          </div>

          <div className="form-group">
            <label>Covered Services</label>
            <div className="services-checklist">
              {services.map((service) => (
                <div key={service.id} className="checkbox-group">
                  <input
                    type="checkbox"
                    id={`service-${service.id}`}
                    checked={selectedServices.get(service.id) || false}
                    onChange={() => toggleServiceCoverage(service.id)}
                  />
                  <label htmlFor={`service-${service.id}`}>{service.name}</label>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={!formData.name}>
              {editingId ? 'Update' : 'Create'} Contract
            </button>
            <button className="btn btn-secondary" onClick={() => {
              setShowCreateForm(false);
              setEditingId(null);
            }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card">
        {contracts.length === 0 ? (
          <div className="empty-state">
            <p>No insurance contracts configured yet.</p>
            <button className="btn btn-primary" onClick={handleCreate} style={{ marginTop: '1rem' }}>
              Create First Contract
            </button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Contract Name</th>
                <th>Per Diem Cap</th>
                <th>Coinsurance</th>
                <th>Copay</th>
                <th>Deductible Enabled</th>
                <th>Covered Services</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((contract) => (
                <tr key={contract.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{contract.name}</div>
                  </td>
                  <td>
                    {contract.perDiemCap ? `$${contract.perDiemCap.toFixed(2)}` : 'N/A'}
                  </td>
                  <td>
                    {contract.coinsurancePct ? `${(contract.coinsurancePct * 100).toFixed(1)}%` : 'N/A'}
                  </td>
                  <td>
                    {contract.copayAmount ? `$${contract.copayAmount.toFixed(2)}` : 'N/A'}
                  </td>
                  <td>
                    <span className={`badge ${contract.deductibleEnabled ? 'badge-success' : 'badge-danger'}`}>
                      {contract.deductibleEnabled ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td>
                    {contract.services.filter(s => s.covered).length} of {services.length}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="btn btn-primary"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() => handleEdit(contract)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() => handleDelete(contract.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default InsuranceContracts;

