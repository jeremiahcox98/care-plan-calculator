import { useEffect, useState } from 'react';
import './Step2Insurance.css';

interface InsuranceContract {
  id: string;
  name: string;
  perDiemCap?: number | null;
  coinsurancePct?: number | null;
  copayAmount?: number | null;
  deductibleEnabled: boolean;
}

interface Step2InsuranceProps {
  data: {
    hasInsurance: boolean;
    insuranceContractId?: string | null;
    individualDeductible?: number;
    familyDeductible?: number;
    individualOOPMax?: number;
    familyOOPMax?: number;
    individualDeductibleMet?: number;
    familyDeductibleMet?: number;
    individualOOPMaxMet?: number;
    familyOOPMaxMet?: number;
  };
  onChange: (data: any) => void;
  onSelfPay?: () => void;
}

function Step2Insurance({ data, onChange, onSelfPay }: Step2InsuranceProps) {
  const [contracts, setContracts] = useState<InsuranceContract[]>([]);
  const [selectedContract, setSelectedContract] = useState<InsuranceContract | null>(null);
  const [showInsuranceForm, setShowInsuranceForm] = useState(data.hasInsurance || !!data.insuranceContractId);

  useEffect(() => {
    loadContracts();
  }, []);

  useEffect(() => {
    if (data.insuranceContractId) {
      const contract = contracts.find(c => c.id === data.insuranceContractId);
      setSelectedContract(contract || null);
    }
  }, [data.insuranceContractId, contracts]);

  const loadContracts = async () => {
    try {
      const contractsList = await window.electronAPI.getInsuranceContracts();
      setContracts(contractsList);
    } catch (error) {
      console.error('Error loading contracts:', error);
    }
  };

  const handleContractChange = (contractId: string) => {
    const contract = contracts.find(c => c.id === contractId);
    setSelectedContract(contract || null);
    onChange({
      ...data,
      insuranceContractId: contractId || null,
      // Reset deductible fields if contract doesn't enable them
      individualDeductible: contract?.deductibleEnabled ? data.individualDeductible : undefined,
      familyDeductible: contract?.deductibleEnabled ? data.familyDeductible : undefined,
      individualOOPMax: contract?.deductibleEnabled ? data.individualOOPMax : undefined,
      familyOOPMax: contract?.deductibleEnabled ? data.familyOOPMax : undefined,
    });
  };

  const handleInsuranceClick = () => {
    setShowInsuranceForm(true);
    onChange({
      ...data,
      hasInsurance: true,
    });
  };

  const handleSelfPayClick = () => {
    onChange({
      ...data,
      hasInsurance: false,
      insuranceContractId: null,
      individualDeductible: undefined,
      familyDeductible: undefined,
      individualOOPMax: undefined,
      familyOOPMax: undefined,
    });
    if (onSelfPay) {
      onSelfPay();
    }
  };

  if (!showInsuranceForm) {
    return (
      <div>
        <h2>Payment Type</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Select how the patient will pay for their care plan.
        </p>
        
        <div className="payment-type-selector">
          <button
            className="payment-type-card"
            onClick={handleInsuranceClick}
          >
            <div className="payment-type-icon">🏥</div>
            <div className="payment-type-title">Insurance</div>
            <div className="payment-type-description">Patient has insurance coverage</div>
          </button>
          
          <button
            className="payment-type-card"
            onClick={handleSelfPayClick}
          >
            <div className="payment-type-icon">💳</div>
            <div className="payment-type-title">Self Pay</div>
            <div className="payment-type-description">Patient will pay directly</div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2>Insurance Information</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
            Select an insurance contract and provide patient-specific details.
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setShowInsuranceForm(false);
            onChange({
              ...data,
              hasInsurance: false,
              insuranceContractId: null,
            });
          }}
          style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
        >
          ← Change Payment Type
        </button>
      </div>

      <div>
          <div className="form-group">
            <label htmlFor="insurance-contract">Insurance Contract *</label>
            <select
              id="insurance-contract"
              value={data.insuranceContractId || ''}
              onChange={(e) => handleContractChange(e.target.value)}
            >
              <option value="">Select a contract...</option>
              {contracts.map((contract) => (
                <option key={contract.id} value={contract.id}>
                  {contract.name}
                </option>
              ))}
            </select>
            {contracts.length === 0 && (
              <small style={{ color: 'var(--text-muted)' }}>
                No contracts configured. <a href="/insurance" target="_blank">Create one in Admin</a>
              </small>
            )}
          </div>

          {selectedContract && (
            <div style={{ 
              background: '#F3F6F9', 
              padding: '1rem', 
              borderRadius: 'var(--border-radius)',
              marginBottom: '1.5rem'
            }}>
              <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>Contract Details:</h4>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                {selectedContract.perDiemCap && <p>Per Diem Cap: ${selectedContract.perDiemCap.toFixed(2)}</p>}
                {selectedContract.coinsurancePct && (
                  <p>Coinsurance: Patient pays {(selectedContract.coinsurancePct * 100).toFixed(1)}%</p>
                )}
                {selectedContract.copayAmount && <p>Copay: ${selectedContract.copayAmount.toFixed(2)}</p>}
                <p>Deductible & OOP Tracking: {selectedContract.deductibleEnabled ? 'Enabled' : 'Disabled'}</p>
                <p style={{ marginTop: '0.5rem', fontStyle: 'italic', fontSize: '0.85rem' }}>
                  {selectedContract.deductibleEnabled 
                    ? 'Enter patient-specific deductible and OOP max values below'
                    : 'This contract does not use deductibles or OOP maximums'}
                </p>
              </div>
            </div>
          )}

          {selectedContract?.deductibleEnabled && (
            <div style={{ marginBottom: '1rem', padding: '1rem', background: '#E8F5E9', borderRadius: 'var(--border-radius)' }}>
              <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>Patient Insurance Details:</p>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                These values are specific to this patient's insurance plan
              </p>
            </div>
          )}

          {selectedContract?.deductibleEnabled && (
            <>
              <div className="form-group">
                <label htmlFor="individual-deductible">Individual Deductible ($)</label>
                <input
                  id="individual-deductible"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.individualDeductible || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      individualDeductible: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
              </div>

              <div className="form-group">
                <label htmlFor="family-deductible">Family Deductible ($)</label>
                <input
                  id="family-deductible"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.familyDeductible || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      familyDeductible: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
              </div>

              <div className="form-group">
                <label htmlFor="individual-oop-max">Individual Out-of-Pocket Maximum ($)</label>
                <input
                  id="individual-oop-max"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.individualOOPMax || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      individualOOPMax: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
              </div>

              <div className="form-group">
                <label htmlFor="family-oop-max">Family Out-of-Pocket Maximum ($)</label>
                <input
                  id="family-oop-max"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.familyOOPMax || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      familyOOPMax: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
              </div>

              <div style={{ marginTop: '2rem', marginBottom: '1rem', padding: '1rem', background: '#FFF3E0', borderRadius: 'var(--border-radius)', border: '1px solid #FFE0B2' }}>
                <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#E65100' }}>Progress Tracking:</p>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Enter how much of each deductible and OOP max has already been met this year
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="individual-deductible-met">Individual Deductible Met ($)</label>
                <input
                  id="individual-deductible-met"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.individualDeductibleMet || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      individualDeductibleMet: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
                <small>How much of the individual deductible has already been met</small>
              </div>

              <div className="form-group">
                <label htmlFor="family-deductible-met">Family Deductible Met ($)</label>
                <input
                  id="family-deductible-met"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.familyDeductibleMet || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      familyDeductibleMet: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
                <small>How much of the family deductible has already been met</small>
              </div>

              <div className="form-group">
                <label htmlFor="individual-oop-max-met">Individual OOP Max Met ($)</label>
                <input
                  id="individual-oop-max-met"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.individualOOPMaxMet || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      individualOOPMaxMet: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
                <small>How much of the individual OOP max has already been met</small>
              </div>

              <div className="form-group">
                <label htmlFor="family-oop-max-met">Family OOP Max Met ($)</label>
                <input
                  id="family-oop-max-met"
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.familyOOPMaxMet || ''}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      familyOOPMaxMet: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                  placeholder="0.00"
                />
                <small>How much of the family OOP max has already been met</small>
              </div>
            </>
          )}
      </div>
    </div>
  );
}

export default Step2Insurance;
