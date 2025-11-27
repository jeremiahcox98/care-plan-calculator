import { useEffect, useState } from 'react';
import './Step3Services.css';

interface ServiceItem {
  serviceId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  covered: boolean;
  visitDay?: number;
}

interface Step3ServicesProps {
  services: ServiceItem[];
  onChange: (services: ServiceItem[]) => void;
  insuranceContractId?: string | null;
}

function Step3Services({ services, onChange, insuranceContractId }: Step3ServicesProps) {
  const [contract, setContract] = useState<any>(null);

  useEffect(() => {
    if (insuranceContractId) {
      loadContract();
    } else {
      setContract(null);
    }
  }, [insuranceContractId]);

  const loadContract = async () => {
    try {
      if (insuranceContractId) {
        const contractData = await window.electronAPI.getInsuranceContract(insuranceContractId);
        setContract(contractData);
        
        // Update service coverage based on contract
        const contractServiceMap = new Map(
          contractData.services.map((cs: any) => [cs.serviceId, cs.covered])
        );
        
        const updatedServices = services.map(s => ({
          ...s,
          covered: contractServiceMap.get(s.serviceId) ?? s.covered,
        }));
        onChange(updatedServices);
      }
    } catch (error) {
      console.error('Error loading contract:', error);
    }
  };
  const updateQuantity = (index: number, quantity: number) => {
    const updated = [...services];
    updated[index].quantity = Math.max(0, quantity);
    if (updated[index].quantity === 0) {
      updated[index].visitDay = undefined;
    } else if (!updated[index].visitDay) {
      updated[index].visitDay = 1; // Default to visit day 1
    }
    onChange(updated);
  };

  const updateVisitDay = (index: number, visitDay: number) => {
    const updated = [...services];
    updated[index].visitDay = visitDay > 0 ? visitDay : undefined;
    onChange(updated);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const totalItems = services.reduce((sum, s) => sum + s.quantity, 0);
  const maxVisitDay = Math.max(...services.filter(s => s.quantity > 0).map(s => s.visitDay || 1), 1);

  return (
    <div>
      <h2>Select Services</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>
        Choose services, quantities, and assign them to visit days. Services on the same day are grouped together for insurance calculations.
      </p>

      {totalItems === 0 && (
        <div style={{ padding: '1rem', background: '#fff3cd', borderRadius: '4px', marginBottom: '1rem', color: '#856404' }}>
          Please select at least one service to continue.
        </div>
      )}

      <div className="services-list">
        {services.map((service, index) => (
          <div key={service.serviceId} className="service-item">
            <div className="service-info">
              <div className="service-name">
                {service.name}
                <span className={`badge ${service.covered ? 'badge-success' : 'badge-danger'}`} style={{ marginLeft: '0.5rem' }}>
                  {service.covered ? 'Covered' : 'Not Covered'}
                </span>
              </div>
              <div className="service-price">{formatCurrency(service.unitPrice)}</div>
            </div>
            <div className="service-controls">
              <div className="service-quantity">
                <button
                  className="btn btn-secondary"
                  style={{ padding: '0.5rem', minWidth: '40px' }}
                  onClick={() => updateQuantity(index, service.quantity - 1)}
                  disabled={service.quantity === 0}
                >
                  -
                </button>
                <input
                  type="number"
                  min="0"
                  value={service.quantity}
                  onChange={(e) => updateQuantity(index, parseInt(e.target.value) || 0)}
                />
                <button
                  className="btn btn-primary"
                  style={{ padding: '0.5rem', minWidth: '40px' }}
                  onClick={() => updateQuantity(index, service.quantity + 1)}
                >
                  +
                </button>
              </div>
              
              {service.quantity > 0 && (
                <div className="service-visit-day">
                  <label>Visit Day:</label>
                  <input
                    type="number"
                    min="1"
                    value={service.visitDay || 1}
                    onChange={(e) => updateVisitDay(index, parseInt(e.target.value) || 1)}
                  />
                </div>
              )}

              {service.quantity > 0 && (
                <span className="service-total">
                  {formatCurrency(service.unitPrice * service.quantity)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {totalItems > 0 && (
        <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#E8F5E9', borderRadius: '4px', fontSize: '0.9rem' }}>
          <strong>Visit Summary:</strong> Services are spread across {maxVisitDay} visit day(s). 
          Services on the same day will be grouped together for insurance per diem cap calculations.
        </div>
      )}
    </div>
  );
}

export default Step3Services;
