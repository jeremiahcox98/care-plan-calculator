import { useState } from 'react';
import './Step4Summary.css';

interface ServiceItem {
  serviceId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  covered: boolean;
  visitDay?: number;
}

interface VisitBreakdown {
  visitDay: number;
  services: ServiceItem[];
  coveredAmount: number;
  coveredAmountAfterCap: number;
  uncoveredAmount: number;
  deductibleUsed: number;
  coinsurancePaid: number;
  copayPaid: number;
  insurancePaid: number;
  patientPays: number;
}

interface Step4SummaryProps {
  patientData: {
    name: string;
    hasInsurance: boolean;
    insuranceContractId?: string | null;
    individualDeductible?: number;
    familyDeductible?: number;
    individualOOPMax?: number;
    familyOOPMax?: number;
  };
  services: ServiceItem[];
  pricing: {
    // Insurance calculation result
    coveredServiceTotal?: number;
    uncoveredServiceTotal?: number;
    deductibleUsedInPlan?: number;
    coinsurancePaid?: number;
    copaysPaid?: number;
    insurancePaid?: number;
    patientTotalResponsibility?: number;
    visitBreakdowns?: VisitBreakdown[];
    deductibleRemaining?: number;
    oopRemaining?: number;
    monthlyPayment: number;
    oneTimePayment: number;
    // Fallback for simple calculation
    totalCost?: number;
    coveredTotal?: number;
    uncoveredTotal?: number;
    breakdown?: Array<{
      service: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      covered: boolean;
    }>;
  } | null;
}

function Step4Summary({ patientData, services, pricing }: Step4SummaryProps) {
  const [expandedVisits, setExpandedVisits] = useState<Set<number>>(new Set());

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const toggleVisit = (visitDay: number) => {
    const newExpanded = new Set(expandedVisits);
    if (newExpanded.has(visitDay)) {
      newExpanded.delete(visitDay);
    } else {
      newExpanded.add(visitDay);
    }
    setExpandedVisits(newExpanded);
  };

  if (!pricing) {
    return <div>Loading pricing information...</div>;
  }

  const hasInsuranceCalc = pricing.visitBreakdowns !== undefined;
  const visitBreakdowns = pricing.visitBreakdowns || [];

  return (
    <div>
      <h2>Care Plan Summary</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>
        Review the details below before creating the care plan. A PDF will be generated automatically.
      </p>

      <div className="summary-section">
        <h3>Patient Information</h3>
        <div className="summary-content">
          <p><strong>Name:</strong> {patientData.name}</p>
          <p><strong>Insurance:</strong> {patientData.hasInsurance ? 'Yes' : 'No'}</p>
          {patientData.hasInsurance && (
            <div style={{ marginTop: '0.5rem', paddingLeft: '1rem', borderLeft: '3px solid #3498db' }}>
              {patientData.individualDeductible && (
                <p><strong>Individual Deductible:</strong> {formatCurrency(patientData.individualDeductible)}</p>
              )}
              {patientData.familyDeductible && (
                <p><strong>Family Deductible:</strong> {formatCurrency(patientData.familyDeductible)}</p>
              )}
              {patientData.individualOOPMax && (
                <p><strong>Individual OOP Max:</strong> {formatCurrency(patientData.individualOOPMax)}</p>
              )}
              {patientData.familyOOPMax && (
                <p><strong>Family OOP Max:</strong> {formatCurrency(patientData.familyOOPMax)}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {hasInsuranceCalc && visitBreakdowns.length > 0 && (
        <div className="summary-section">
          <h3>Per-Visit Breakdown</h3>
          <div className="visits-list">
            {visitBreakdowns.map((visit) => (
              <div key={visit.visitDay} className="visit-card">
                <div 
                  className="visit-header"
                  onClick={() => toggleVisit(visit.visitDay)}
                  style={{ cursor: 'pointer' }}
                >
                  <div>
                    <strong>Visit Day {visit.visitDay}</strong>
                    <span style={{ marginLeft: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      {visit.services.length} service(s)
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                      Patient Pays: {formatCurrency(visit.patientPays)}
                    </span>
                    <span style={{ fontSize: '1.2rem' }}>
                      {expandedVisits.has(visit.visitDay) ? '▼' : '▶'}
                    </span>
                  </div>
                </div>
                
                {expandedVisits.has(visit.visitDay) && (
                  <div className="visit-details">
                    <div className="visit-services">
                      <strong>Services:</strong>
                      {visit.services.map((service, idx) => (
                        <div key={idx} style={{ marginLeft: '1rem', marginTop: '0.5rem' }}>
                          {service.name} × {service.quantity} = {formatCurrency(service.unitPrice * service.quantity)}
                          <span className={`badge ${service.covered ? 'badge-success' : 'badge-danger'}`} style={{ marginLeft: '0.5rem' }}>
                            {service.covered ? 'Covered' : 'Uncovered'}
                          </span>
                        </div>
                      ))}
                    </div>
                    
                    <div className="visit-calculations">
                      <div className="calc-row">
                        <span>Covered Amount:</span>
                        <span>{formatCurrency(visit.coveredAmount)}</span>
                      </div>
                      {visit.coveredAmountAfterCap !== visit.coveredAmount && (
                        <div className="calc-row">
                          <span>After Per Diem Cap:</span>
                          <span>{formatCurrency(visit.coveredAmountAfterCap)}</span>
                        </div>
                      )}
                      <div className="calc-row">
                        <span>Uncovered Amount:</span>
                        <span>{formatCurrency(visit.uncoveredAmount)}</span>
                      </div>
                      {visit.deductibleUsed > 0 && (
                        <div className="calc-row">
                          <span>Deductible Used:</span>
                          <span>{formatCurrency(visit.deductibleUsed)}</span>
                        </div>
                      )}
                      {visit.coinsurancePaid > 0 && (
                        <div className="calc-row">
                          <span>Coinsurance (Patient):</span>
                          <span>{formatCurrency(visit.coinsurancePaid)}</span>
                        </div>
                      )}
                      {visit.copayPaid > 0 && (
                        <div className="calc-row">
                          <span>Copay:</span>
                          <span>{formatCurrency(visit.copayPaid)}</span>
                        </div>
                      )}
                      {visit.insurancePaid > 0 && (
                        <div className="calc-row">
                          <span>Insurance Pays:</span>
                          <span style={{ color: 'var(--success)' }}>{formatCurrency(visit.insurancePaid)}</span>
                        </div>
                      )}
                      <div className="calc-row" style={{ borderTop: '2px solid #333', paddingTop: '0.5rem', marginTop: '0.5rem', fontWeight: 600 }}>
                        <span>Patient Total:</span>
                        <span style={{ color: 'var(--primary-color)' }}>{formatCurrency(visit.patientPays)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="summary-section">
        <h3>Financial Transparency</h3>
        <div className="pricing-summary">
          <div className="pricing-item">
            <span>Covered Service Total:</span>
            <span className="pricing-value">
              {formatCurrency(pricing.coveredServiceTotal || pricing.coveredTotal || 0)}
            </span>
          </div>
          <div className="pricing-item">
            <span>Uncovered Service Total:</span>
            <span className="pricing-value">
              {formatCurrency(pricing.uncoveredServiceTotal || pricing.uncoveredTotal || 0)}
            </span>
          </div>
          {hasInsuranceCalc && (
            <>
              <div className="pricing-item">
                <span>Deductible Used in Plan:</span>
                <span className="pricing-value">
                  {formatCurrency(pricing.deductibleUsedInPlan || 0)}
                </span>
              </div>
              <div className="pricing-item">
                <span>Coinsurance Paid:</span>
                <span className="pricing-value">
                  {formatCurrency(pricing.coinsurancePaid || 0)}
                </span>
              </div>
              <div className="pricing-item">
                <span>Copays Paid:</span>
                <span className="pricing-value">
                  {formatCurrency(pricing.copaysPaid || 0)}
                </span>
              </div>
              <div className="pricing-item">
                <span>Insurance Paid:</span>
                <span className="pricing-value" style={{ color: 'var(--success)' }}>
                  {formatCurrency(pricing.insurancePaid || 0)}
                </span>
              </div>
            </>
          )}
          <div className="pricing-item" style={{ borderTop: '2px solid #333', paddingTop: '1rem', marginTop: '0.5rem' }}>
            <span><strong>Patient Total Responsibility:</strong></span>
            <span className="pricing-value pricing-highlight">
              {formatCurrency(pricing.patientTotalResponsibility || pricing.totalCost || 0)}
            </span>
          </div>
        </div>
      </div>

      <div className="summary-section">
        <h3>Payment Options</h3>
        <div className="pricing-summary">
          <div className="pricing-item">
            <span>Monthly Payment (3 months):</span>
            <span className="pricing-value pricing-highlight">{formatCurrency(pricing.monthlyPayment)}</span>
          </div>
          <div className="pricing-item">
            <span>One-Time Payment:</span>
            <span className="pricing-value pricing-highlight">{formatCurrency(pricing.oneTimePayment)}</span>
          </div>
        </div>
      </div>

      {hasInsuranceCalc && pricing.deductibleRemaining !== undefined && (
        <div className="summary-section">
          <h3>Progress Tracking</h3>
          <div className="summary-content">
            <p><strong>Deductible Remaining:</strong> {formatCurrency(pricing.deductibleRemaining)}</p>
            {pricing.oopRemaining !== undefined && (
              <p><strong>OOP Max Remaining:</strong> {formatCurrency(pricing.oopRemaining)}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Step4Summary;
