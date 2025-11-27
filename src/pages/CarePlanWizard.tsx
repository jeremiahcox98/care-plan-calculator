import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Step1PatientInfo from '../components/wizard/Step1PatientInfo';
import Step2Insurance from '../components/wizard/Step2Insurance';
import Step3Services from '../components/wizard/Step3Services';
import Step4Summary from '../components/wizard/Step4Summary';
import '../App.css';
import './CarePlanWizard.css';

interface PatientData {
  name: string;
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
}

interface ServiceItem {
  serviceId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  covered: boolean;
  visitDay?: number;
}

function CarePlanWizard() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [patientData, setPatientData] = useState<PatientData>({
    name: '',
    hasInsurance: false,
    insuranceContractId: null,
  });
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [pricing, setPricing] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadServices();
  }, []);

  useEffect(() => {
    if (services.length > 0 && currentStep >= 3) {
      calculatePricing();
    }
  }, [services, currentStep, patientData.insuranceContractId, patientData.hasInsurance]);

  const loadServices = async () => {
    try {
      // First ensure services are initialized
      await window.electronAPI.initializeServices();
      
      // Then load them
      const serviceList = await window.electronAPI.getServices();
      
      if (serviceList.length === 0) {
        console.warn('No services found, initializing...');
        // Try initializing again
        await window.electronAPI.initializeServices();
        const retryList = await window.electronAPI.getServices();
        setServices(
          retryList.map((s: any) => ({
            serviceId: s.id,
            name: s.name,
            unitPrice: s.defaultPrice,
            quantity: 0,
            covered: s.covered,
          }))
        );
      } else {
        setServices(
          serviceList.map((s: any) => ({
            serviceId: s.id,
            name: s.name,
            unitPrice: s.defaultPrice,
            quantity: 0,
            covered: s.covered,
          }))
        );
      }
    } catch (error) {
      console.error('Error loading services:', error);
    }
  };

  const calculatePricing = async () => {
    try {
      // Get insurance contract if selected
      let contract = null;
      if (patientData.insuranceContractId) {
        contract = await window.electronAPI.getInsuranceContract(patientData.insuranceContractId);
      }

      // Use insurance calculation if contract exists, otherwise use simple calculation
      if (contract && patientData.hasInsurance) {
        // Map services to include visit days and check contract coverage
        const contractServiceMap = new Map(
          contract.services.map((cs: any) => [cs.serviceId, cs.covered])
        );

        const servicesWithCoverage = services.map(s => ({
          ...s,
          covered: contractServiceMap.get(s.serviceId) ?? s.covered,
          visitDay: s.visitDay || 1,
        }));

        // Create set of covered service IDs
        const coveredServiceIds = new Set(
          contract.services.filter((cs: any) => cs.covered).map((cs: any) => cs.serviceId)
        );

        const result = await window.electronAPI.calculateInsurancePricing({
          services: servicesWithCoverage,
          contract: {
            id: contract.id,
            name: contract.name,
            perDiemCap: contract.perDiemCap,
            coinsurancePct: contract.coinsurancePct,
            copayAmount: contract.copayAmount,
            deductibleEnabled: contract.deductibleEnabled,
            coveredServiceIds: Array.from(coveredServiceIds), // Convert Set to Array for IPC
          },
          patientDeductible: patientData.individualDeductible || 0,
          patientOOPMax: patientData.individualOOPMax || 0,
          patientDeductibleMet: patientData.individualDeductibleMet || 0,
          patientOOPMaxMet: patientData.individualOOPMaxMet || 0,
        });
        setPricing(result);
      } else {
        // Fallback to simple calculation
        const result = await window.electronAPI.calculatePricing(services);
        setPricing(result);
      }
    } catch (error) {
      console.error('Error calculating pricing:', error);
    }
  };

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Create patient
      const patient = await window.electronAPI.createPatient(patientData);

      // Prepare care plan data
      const carePlanData = {
        patientId: patient.id,
        insuranceContractId: patientData.insuranceContractId || null,
        totalCost: pricing.patientTotalResponsibility || pricing.totalCost,
        monthlyPayment: pricing.monthlyPayment,
        oneTimePayment: pricing.oneTimePayment,
        deductibleRemaining: pricing.deductibleRemaining || 0,
        oopRemaining: pricing.oopRemaining || 0,
        individualDeductibleMet: patientData.individualDeductibleMet,
        familyDeductibleMet: patientData.familyDeductibleMet,
        individualOOPMaxMet: patientData.individualOOPMaxMet,
        familyOOPMaxMet: patientData.familyOOPMaxMet,
        items: services
          .filter((s) => s.quantity > 0)
          .map((s) => ({
            serviceId: s.serviceId,
            quantity: s.quantity,
            unitPrice: s.unitPrice,
            totalPrice: s.unitPrice * s.quantity,
            visitDay: s.visitDay || 1,
          })),
      };

      // Create care plan (this will also generate PDF)
      const createdPlan = await window.electronAPI.createCarePlan(carePlanData);

      const message = createdPlan.pdfPath
        ? `Care plan created successfully!\n\nPDF saved to:\n${createdPlan.pdfPath}\n\nWould you like to open it now?`
        : 'Care plan created successfully!';
      
      if (createdPlan.pdfPath && confirm(message)) {
        try {
          await window.electronAPI.openPDF(createdPlan.pdfPath);
        } catch (error) {
          console.error('Error opening PDF:', error);
        }
      }
      
      navigate('/');
    } catch (error) {
      console.error('Error creating care plan:', error);
      alert('Failed to create care plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return patientData.name.trim().length > 0;
      case 2:
        return true; // Insurance is optional
      case 3:
        return services.some((s) => s.quantity > 0);
      case 4:
        return pricing !== null;
      default:
        return false;
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h2>Create Care Plan</h2>
          <p style={{ color: 'var(--text-muted)' }}>Follow the steps to generate a new plan</p>
        </div>
      </div>

      <div className="wizard-container">
        <div className="wizard-steps">
          <div className={`wizard-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
            <div className="wizard-step-number">1</div>
            <div>Patient Info</div>
          </div>
          <div className={`wizard-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
            <div className="wizard-step-number">2</div>
            <div>Insurance</div>
          </div>
          <div className={`wizard-step ${currentStep >= 3 ? 'active' : ''} ${currentStep > 3 ? 'completed' : ''}`}>
            <div className="wizard-step-number">3</div>
            <div>Services</div>
          </div>
          <div className={`wizard-step ${currentStep >= 4 ? 'active' : ''}`}>
            <div className="wizard-step-number">4</div>
            <div>Summary</div>
          </div>
        </div>

        <div className="card wizard-card">
          <div className="wizard-content">
            {currentStep === 1 && (
              <Step1PatientInfo
                data={patientData}
                onChange={setPatientData}
              />
            )}
            {currentStep === 2 && (
              <Step2Insurance
                data={patientData}
                onChange={setPatientData}
                onSelfPay={() => {
                  setCurrentStep(3);
                }}
              />
            )}
            {currentStep === 3 && (
              <Step3Services
                services={services}
                onChange={setServices}
                insuranceContractId={patientData.insuranceContractId}
              />
            )}
            {currentStep === 4 && (
              <Step4Summary
                patientData={patientData}
                services={services.filter((s) => s.quantity > 0)}
                pricing={pricing}
              />
            )}
          </div>

          <div className="wizard-actions">
            <button
              className="btn btn-secondary"
              onClick={handleBack}
              disabled={currentStep === 1}
            >
              Back
            </button>
            {currentStep < 4 ? (
              <button
                className="btn btn-primary"
                onClick={handleNext}
                disabled={!canProceed()}
              >
                Next Step
              </button>
            ) : (
              <button
                className="btn btn-success"
                onClick={handleSubmit}
                disabled={!canProceed() || loading}
              >
                {loading ? 'Creating...' : 'Create Care Plan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CarePlanWizard;
