export interface InsuranceContract {
  id: string;
  name: string;
  perDiemCap?: number | null;
  coinsurancePct?: number | null; // e.g., 0.20 for 20% patient pays
  copayAmount?: number | null;
  deductibleEnabled: boolean;
  coveredServiceIds?: Set<string>; // Service IDs that are covered by this contract
}

export interface ServiceItem {
  serviceId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  covered: boolean;
  visitDay: number;
}

export interface VisitBreakdown {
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

export interface InsuranceCalculationResult {
  // Totals
  coveredServiceTotal: number;
  uncoveredServiceTotal: number;
  deductibleUsedInPlan: number;
  coinsurancePaid: number;
  copaysPaid: number;
  insurancePaid: number;
  patientTotalResponsibility: number;
  
  // Per-visit breakdowns
  visitBreakdowns: VisitBreakdown[];
  
  // Progress tracking
  deductibleRemaining: number;
  oopRemaining: number;
  
  // Final payment options
  monthlyPayment: number;
  oneTimePayment: number;
}

export function calculateInsurancePricing(
  services: ServiceItem[],
  contract: InsuranceContract | null,
  patientDeductible: number = 0,
  patientOOPMax: number = 0,
  patientDeductibleMet: number = 0,
  patientOOPMaxMet: number = 0
): InsuranceCalculationResult {
  // Group services by visit day
  const visitsByDay = new Map<number, ServiceItem[]>();
  services.forEach(service => {
    if (service.quantity > 0) {
      const day = service.visitDay || 1;
      if (!visitsByDay.has(day)) {
        visitsByDay.set(day, []);
      }
      visitsByDay.get(day)!.push(service);
    }
  });

  const visitBreakdowns: VisitBreakdown[] = [];
  // Calculate remaining amounts by subtracting what's already been met
  let deductibleRemaining = Math.max(0, patientDeductible - patientDeductibleMet);
  let oopRemaining = Math.max(0, patientOOPMax - patientOOPMaxMet);
  let totalDeductibleUsed = 0;
  let totalCoinsurancePaid = 0;
  let totalCopaysPaid = 0;
  let totalInsurancePaid = 0;
  let totalPatientPays = 0;
  let totalCoveredAmount = 0;
  let totalUncoveredAmount = 0;

  // Process each visit day
  const sortedDays = Array.from(visitsByDay.keys()).sort((a, b) => a - b);
  
  for (const day of sortedDays) {
    const dayServices = visitsByDay.get(day)!;
    
    // Calculate covered and uncovered amounts for this visit
    let coveredAmount = 0;
    let uncoveredAmount = 0;
    
    dayServices.forEach(service => {
      const serviceTotal = service.unitPrice * service.quantity;
      // Check if service is covered by contract
      const isCoveredByContract = contract?.coveredServiceIds?.has(service.serviceId) ?? service.covered;
      
      if (contract && isCoveredByContract) {
        coveredAmount += serviceTotal;
      } else {
        uncoveredAmount += serviceTotal;
      }
    });

    // Apply per diem cap if contract has one
    let coveredAmountAfterCap = coveredAmount;
    if (contract?.perDiemCap && coveredAmount > contract.perDiemCap) {
      coveredAmountAfterCap = contract.perDiemCap;
    }

    // Calculate who pays what for this visit
    let visitDeductibleUsed = 0;
    let visitCoinsurancePaid = 0;
    let visitCopayPaid = 0;
    let visitInsurancePaid = 0;
    let visitPatientPays = uncoveredAmount; // Patient always pays uncovered

    if (contract && coveredAmountAfterCap > 0) {
      // Apply copay if contract uses copays
      if (contract.copayAmount) {
        visitCopayPaid = contract.copayAmount;
        visitPatientPays += visitCopayPaid;
        visitInsurancePaid = coveredAmountAfterCap - visitCopayPaid;
      } else {
        // Apply deductible first
        if (deductibleRemaining > 0) {
          const deductibleToUse = Math.min(deductibleRemaining, coveredAmountAfterCap);
          visitDeductibleUsed = deductibleToUse;
          deductibleRemaining -= deductibleToUse;
          visitPatientPays += deductibleToUse;
          
          // Remaining after deductible
          const remainingAfterDeductible = coveredAmountAfterCap - deductibleToUse;
          
          // Apply coinsurance if deductible is met
          if (remainingAfterDeductible > 0 && contract.coinsurancePct) {
            visitCoinsurancePaid = remainingAfterDeductible * contract.coinsurancePct;
            visitInsurancePaid = remainingAfterDeductible * (1 - contract.coinsurancePct);
            visitPatientPays += visitCoinsurancePaid;
          } else if (remainingAfterDeductible > 0) {
            // No coinsurance, insurance pays remainder
            visitInsurancePaid = remainingAfterDeductible;
          }
        } else {
          // Deductible already met, apply coinsurance
          if (contract.coinsurancePct) {
            visitCoinsurancePaid = coveredAmountAfterCap * contract.coinsurancePct;
            visitInsurancePaid = coveredAmountAfterCap * (1 - contract.coinsurancePct);
            visitPatientPays += visitCoinsurancePaid;
          } else {
            // No coinsurance, insurance pays all
            visitInsurancePaid = coveredAmountAfterCap;
          }
        }
      }
    } else if (coveredAmountAfterCap > 0 && !contract) {
      // No contract but services marked as covered - patient pays all
      visitPatientPays += coveredAmountAfterCap;
    }

    // Track OOP remaining
    if (oopRemaining > 0) {
      oopRemaining = Math.max(0, oopRemaining - visitPatientPays);
    }

    visitBreakdowns.push({
      visitDay: day,
      services: dayServices,
      coveredAmount,
      coveredAmountAfterCap,
      uncoveredAmount,
      deductibleUsed: visitDeductibleUsed,
      coinsurancePaid: visitCoinsurancePaid,
      copayPaid: visitCopayPaid,
      insurancePaid: visitInsurancePaid,
      patientPays: visitPatientPays,
    });

    // Accumulate totals
    totalCoveredAmount += coveredAmount;
    totalUncoveredAmount += uncoveredAmount;
    totalDeductibleUsed += visitDeductibleUsed;
    totalCoinsurancePaid += visitCoinsurancePaid;
    totalCopaysPaid += visitCopayPaid;
    totalInsurancePaid += visitInsurancePaid;
    totalPatientPays += visitPatientPays;
  }

  // Calculate payment options
  const monthlyPayment = (totalUncoveredAmount * 0.9 + totalPatientPays) / 3;
  const oneTimePayment = totalUncoveredAmount * 0.8 + totalPatientPays;

  return {
    coveredServiceTotal: totalCoveredAmount,
    uncoveredServiceTotal: totalUncoveredAmount,
    deductibleUsedInPlan: totalDeductibleUsed,
    coinsurancePaid: totalCoinsurancePaid,
    copaysPaid: totalCopaysPaid,
    insurancePaid: totalInsurancePaid,
    patientTotalResponsibility: totalPatientPays,
    visitBreakdowns,
    deductibleRemaining,
    oopRemaining,
    monthlyPayment,
    oneTimePayment,
  };
}

