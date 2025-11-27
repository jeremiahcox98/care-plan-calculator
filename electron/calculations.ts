export interface ServiceItem {
  serviceId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  covered: boolean;
}

export interface PricingResult {
  totalCost: number;
  monthlyPayment: number;
  oneTimePayment: number;
  coveredTotal: number;
  uncoveredTotal: number;
  breakdown: {
    service: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    covered: boolean;
  }[];
}

export function calculateCarePlanPricing(services: ServiceItem[]): PricingResult {
  let coveredTotal = 0;
  let uncoveredTotal = 0;
  const breakdown: PricingResult['breakdown'] = [];

  services.forEach((service) => {
    if (service.quantity <= 0) return;

    const totalPrice = service.unitPrice * service.quantity;

    if (service.covered) {
      coveredTotal += totalPrice;
    } else {
      uncoveredTotal += totalPrice;
    }

    breakdown.push({
      service: service.name,
      quantity: service.quantity,
      unitPrice: service.unitPrice,
      totalPrice,
      covered: service.covered,
    });
  });

  // Total cost (covered + uncovered)
  const totalCost = coveredTotal + uncoveredTotal;

  // Monthly Plan (3 months): covered_total + uncovered_total * 0.9, divided by 3
  const monthlyPlanTotal = coveredTotal + uncoveredTotal * 0.9;
  const monthlyPayment = monthlyPlanTotal / 3;

  // Pay-in-full: covered_total + uncovered_total * 0.8
  const oneTimePayment = coveredTotal + uncoveredTotal * 0.8;

  return {
    totalCost,
    monthlyPayment,
    oneTimePayment,
    coveredTotal,
    uncoveredTotal,
    breakdown,
  };
}

