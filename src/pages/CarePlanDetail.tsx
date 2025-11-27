import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '../App.css';
import './CarePlanDetail.css';

interface CarePlanDetail {
  id: string;
  patient: {
    id: string;
    name: string;
    hasInsurance: boolean;
    individualDeductible?: number | null;
    familyDeductible?: number | null;
    individualOOPMax?: number | null;
    familyOOPMax?: number | null;
  };
  insuranceContract?: {
    id: string;
    name: string;
    perDiemCap?: number | null;
    coinsurancePct?: number | null;
    copayAmount?: number | null;
    deductibleEnabled: boolean;
  } | null;
  totalCost: number;
  monthlyPayment: number;
  oneTimePayment: number;
  pdfPath?: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    visitDay: number;
    service: {
      id: string;
      name: string;
      covered: boolean;
    };
  }>;
  insuranceProgress?: {
    deductibleRemaining: number;
    oopRemaining: number;
  } | null;
}

function CarePlanDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [carePlan, setCarePlan] = useState<CarePlanDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadCarePlan(id);
    }
  }, [id]);

  const loadCarePlan = async (planId: string) => {
    try {
      const plan = await window.electronAPI.getCarePlan(planId);
      setCarePlan(plan);
      
      // Recalculate insurance pricing to show breakdown
      if (plan.insuranceContract && plan.patient.hasInsurance) {
        try {
          const contract = plan.insuranceContract as any;
          const coveredServiceIds = new Set(
            (contract.services || [])
              .filter((cs: any) => cs.covered)
              .map((cs: any) => cs.serviceId)
          );

          const services = plan.items.map((item: any) => ({
            serviceId: item.serviceId,
            name: item.service.name,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            covered: coveredServiceIds.has(item.serviceId),
            visitDay: item.visitDay || 1,
          }));

          const insuranceCalc = await window.electronAPI.calculateInsurancePricing({
            services,
            contract: {
              id: contract.id,
              name: contract.name,
              perDiemCap: contract.perDiemCap,
              coinsurancePct: contract.coinsurancePct,
              copayAmount: contract.copayAmount,
              deductibleEnabled: contract.deductibleEnabled,
              coveredServiceIds: Array.from(coveredServiceIds),
            },
            patientDeductible: plan.patient.individualDeductible || 0,
            patientOOPMax: plan.patient.individualOOPMax || 0,
          });
          
          // Store calculation result for display
          (plan as any).insuranceCalculation = insuranceCalc;
          setCarePlan(plan);
        } catch (calcError) {
          console.error('Error calculating insurance:', calcError);
        }
      }
    } catch (error) {
      console.error('Error loading care plan:', error);
      alert('Failed to load care plan');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPDF = async () => {
    if (!carePlan?.pdfPath) {
      alert('PDF not found for this care plan');
      return;
    }
    try {
      const result = await window.electronAPI.openPDF(carePlan.pdfPath);
      if (!result.success) {
        alert('Failed to open PDF. It may have been moved or deleted.');
      }
    } catch (error) {
      console.error('Error opening PDF:', error);
      alert('Failed to open PDF');
    }
  };

  const handleShowPDFInFolder = async () => {
    if (!carePlan?.pdfPath) {
      alert('PDF not found for this care plan');
      return;
    }
    try {
      await window.electronAPI.showPDFInFolder(carePlan.pdfPath);
    } catch (error) {
      console.error('Error showing PDF in folder:', error);
      alert('Failed to show PDF in folder');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (loading) {
    return <div className="empty-state">Loading...</div>;
  }

  if (!carePlan) {
    return (
      <div className="empty-state">
        <h3>Care plan not found</h3>
        <button onClick={() => navigate('/')} className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="detail-header">
        <button
          className="btn btn-secondary"
          onClick={() => navigate('/')}
          style={{ marginBottom: '1rem' }}
        >
          ← Back to Dashboard
        </button>
        <div className="detail-title-actions">
          <h2>Care Plan Details</h2>
          {carePlan.pdfPath && (
            <div className="pdf-actions">
              <button className="btn btn-primary" onClick={handleOpenPDF}>
                📄 Open PDF
              </button>
              <button className="btn btn-secondary" onClick={handleShowPDFInFolder}>
                📁 Show in Folder
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Patient Information</h3>
        <div className="detail-section">
          <p><strong>Name:</strong> {carePlan.patient.name}</p>
          <p>
            <strong>Insurance:</strong>{' '}
            <span className={`badge ${carePlan.patient.hasInsurance ? 'badge-success' : 'badge-danger'}`}>
              {carePlan.patient.hasInsurance ? 'Yes' : 'No'}
            </span>
          </p>
          {carePlan.patient.hasInsurance && (
            <div className="insurance-details">
              {carePlan.patient.individualDeductible && (
                <p><strong>Individual Deductible:</strong> {formatCurrency(carePlan.patient.individualDeductible)}</p>
              )}
              {carePlan.patient.familyDeductible && (
                <p><strong>Family Deductible:</strong> {formatCurrency(carePlan.patient.familyDeductible)}</p>
              )}
              {carePlan.patient.individualOOPMax && (
                <p><strong>Individual OOP Max:</strong> {formatCurrency(carePlan.patient.individualOOPMax)}</p>
              )}
              {carePlan.patient.familyOOPMax && (
                <p><strong>Family OOP Max:</strong> {formatCurrency(carePlan.patient.familyOOPMax)}</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Services</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Service</th>
              <th>Visit Day</th>
              <th>Covered</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {carePlan.items.map((item) => (
              <tr key={item.id}>
                <td>{item.service.name}</td>
                <td>{item.visitDay || 1}</td>
                <td>
                  <span className={`badge ${item.service.covered ? 'badge-success' : 'badge-danger'}`}>
                    {item.service.covered ? 'Yes' : 'No'}
                  </span>
                </td>
                <td>{item.quantity}</td>
                <td>{formatCurrency(item.unitPrice)}</td>
                <td>{formatCurrency(item.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(carePlan as any).insuranceCalculation && (
        <div className="card">
          <h3>Financial Transparency</h3>
          <div className="pricing-summary">
            <div className="pricing-item">
              <span>Covered Service Total:</span>
              <span className="pricing-value">
                {formatCurrency((carePlan as any).insuranceCalculation.coveredServiceTotal || 0)}
              </span>
            </div>
            <div className="pricing-item">
              <span>Uncovered Service Total:</span>
              <span className="pricing-value">
                {formatCurrency((carePlan as any).insuranceCalculation.uncoveredServiceTotal || 0)}
              </span>
            </div>
            <div className="pricing-item">
              <span>Deductible Used in Plan:</span>
              <span className="pricing-value">
                {formatCurrency((carePlan as any).insuranceCalculation.deductibleUsedInPlan || 0)}
              </span>
            </div>
            <div className="pricing-item">
              <span>Coinsurance Paid:</span>
              <span className="pricing-value">
                {formatCurrency((carePlan as any).insuranceCalculation.coinsurancePaid || 0)}
              </span>
            </div>
            <div className="pricing-item">
              <span>Copays Paid:</span>
              <span className="pricing-value">
                {formatCurrency((carePlan as any).insuranceCalculation.copaysPaid || 0)}
              </span>
            </div>
            <div className="pricing-item">
              <span>Insurance Paid:</span>
              <span className="pricing-value" style={{ color: 'var(--success)' }}>
                {formatCurrency((carePlan as any).insuranceCalculation.insurancePaid || 0)}
              </span>
            </div>
            <div className="pricing-item" style={{ borderTop: '2px solid #333', paddingTop: '1rem', marginTop: '0.5rem' }}>
              <span><strong>Patient Total Responsibility:</strong></span>
              <span className="pricing-value pricing-highlight">
                {formatCurrency((carePlan as any).insuranceCalculation.patientTotalResponsibility || carePlan.totalCost)}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Payment Options</h3>
        <div className="pricing-summary">
          <div className="pricing-item">
            <span>Monthly Payment (3 months):</span>
            <span className="pricing-value pricing-highlight">{formatCurrency(carePlan.monthlyPayment)}</span>
          </div>
          <div className="pricing-item">
            <span>One-Time Payment:</span>
            <span className="pricing-value pricing-highlight">{formatCurrency(carePlan.oneTimePayment)}</span>
          </div>
        </div>
      </div>

      {carePlan.insuranceProgress && (
        <div className="card">
          <h3>Progress Tracking</h3>
          <div className="summary-content">
            <p><strong>Deductible Remaining:</strong> {formatCurrency(carePlan.insuranceProgress.deductibleRemaining)}</p>
            <p><strong>OOP Max Remaining:</strong> {formatCurrency(carePlan.insuranceProgress.oopRemaining)}</p>
          </div>
        </div>
      )}

      <div className="card">
        <p><strong>Created:</strong> {formatDate(carePlan.createdAt)}</p>
        {carePlan.pdfPath && (
          <p><strong>PDF Location:</strong> <code>{carePlan.pdfPath}</code></p>
        )}
      </div>
    </div>
  );
}

export default CarePlanDetail;
