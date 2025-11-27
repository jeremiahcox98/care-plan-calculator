import { calculateCarePlanPricing, ServiceItem } from '../electron/calculations';

describe('Care Plan Pricing Calculations', () => {
  describe('calculateCarePlanPricing', () => {
    it('should calculate total cost correctly for covered services only', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'Chiropractic Adjustment',
          unitPrice: 60,
          quantity: 2,
          covered: true,
        },
        {
          serviceId: '2',
          name: 'Myofascial Release',
          unitPrice: 30,
          quantity: 3,
          covered: true,
        },
      ];

      const result = calculateCarePlanPricing(services);

      expect(result.totalCost).toBe(210); // (60 * 2) + (30 * 3) = 120 + 90
      expect(result.coveredTotal).toBe(210);
      expect(result.uncoveredTotal).toBe(0);
      expect(result.monthlyPayment).toBe(70); // 210 / 3
      expect(result.oneTimePayment).toBe(210); // covered_total + uncovered_total * 0.8
    });

    it('should calculate total cost correctly for uncovered services only', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'K-Laser',
          unitPrice: 55,
          quantity: 2,
          covered: false,
        },
      ];

      const result = calculateCarePlanPricing(services);

      expect(result.totalCost).toBe(110); // 55 * 2
      expect(result.coveredTotal).toBe(0);
      expect(result.uncoveredTotal).toBe(110);
      expect(result.monthlyPayment).toBeCloseTo(33, 2); // (0 + 110 * 0.9) / 3 = 33
      expect(result.oneTimePayment).toBe(88); // 0 + 110 * 0.8
    });

    it('should calculate mixed covered and uncovered services correctly', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'Chiropractic Adjustment',
          unitPrice: 60,
          quantity: 2,
          covered: true,
        },
        {
          serviceId: '2',
          name: 'K-Laser',
          unitPrice: 55,
          quantity: 1,
          covered: false,
        },
      ];

      const result = calculateCarePlanPricing(services);

      expect(result.totalCost).toBe(175); // (60 * 2) + (55 * 1) = 120 + 55
      expect(result.coveredTotal).toBe(120);
      expect(result.uncoveredTotal).toBe(55);
      expect(result.monthlyPayment).toBeCloseTo(49.5, 2); // (120 + 55 * 0.9) / 3 = 49.5
      expect(result.oneTimePayment).toBe(164); // 120 + 55 * 0.8
    });

    it('should handle zero quantity services', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'Chiropractic Adjustment',
          unitPrice: 60,
          quantity: 0,
          covered: true,
        },
        {
          serviceId: '2',
          name: 'K-Laser',
          unitPrice: 55,
          quantity: 1,
          covered: false,
        },
      ];

      const result = calculateCarePlanPricing(services);

      expect(result.totalCost).toBe(55);
      expect(result.coveredTotal).toBe(0);
      expect(result.uncoveredTotal).toBe(55);
      expect(result.breakdown.length).toBe(1); // Only one service with quantity > 0
    });

    it('should return correct breakdown structure', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'Chiropractic Adjustment',
          unitPrice: 60,
          quantity: 2,
          covered: true,
        },
      ];

      const result = calculateCarePlanPricing(services);

      expect(result.breakdown).toHaveLength(1);
      expect(result.breakdown[0]).toEqual({
        service: 'Chiropractic Adjustment',
        quantity: 2,
        unitPrice: 60,
        totalPrice: 120,
        covered: true,
      });
    });

    it('should handle empty services array', () => {
      const services: ServiceItem[] = [];
      const result = calculateCarePlanPricing(services);

      expect(result.totalCost).toBe(0);
      expect(result.coveredTotal).toBe(0);
      expect(result.uncoveredTotal).toBe(0);
      expect(result.monthlyPayment).toBe(0);
      expect(result.oneTimePayment).toBe(0);
      expect(result.breakdown).toHaveLength(0);
    });

    it('should calculate monthly payment with discount correctly', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'Uncovered Service',
          unitPrice: 100,
          quantity: 1,
          covered: false,
        },
      ];

      const result = calculateCarePlanPricing(services);

      // Monthly: (0 + 100 * 0.9) / 3 = 30
      expect(result.monthlyPayment).toBeCloseTo(30, 2);
    });

    it('should calculate one-time payment with discount correctly', () => {
      const services: ServiceItem[] = [
        {
          serviceId: '1',
          name: 'Uncovered Service',
          unitPrice: 100,
          quantity: 1,
          covered: false,
        },
      ];

      const result = calculateCarePlanPricing(services);

      // One-time: 0 + 100 * 0.8 = 80
      expect(result.oneTimePayment).toBe(80);
    });
  });
});

