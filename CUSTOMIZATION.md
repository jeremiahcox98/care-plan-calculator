# Customization Guide

## Customizing Clinic Information in PDFs

To customize the clinic name and contact information in generated PDFs, edit the `electron/pdf-generator.ts` file:

```typescript
// Around line 87-96
{
  text: 'Clinic Name',  // Change this to your clinic name
  style: 'subheader',
  alignment: 'center',
  margin: [0, 0, 0, 5],
},
{
  text: '123 Main Street, City, State 12345 | Phone: (555) 123-4567',  // Update address and phone
  style: 'contact',
  alignment: 'center',
  margin: [0, 0, 0, 30],
},
```

After making changes, rebuild the Electron app:
```bash
npm run build:electron
```

## Adding Custom Services

Services can be added through the Admin Panel in the app, or you can add them directly to the database initialization in `electron/main.ts` (around line 174-183).

## Modifying Pricing Calculations

Pricing calculations are in `electron/calculations.ts`. The formulas are:

- **Monthly Plan Discount**: 10% off uncovered services (0.9 multiplier)
- **One-Time Payment Discount**: 20% off uncovered services (0.8 multiplier)
- **Monthly Payment Period**: 3 months

To modify these, edit the `calculateCarePlanPricing` function.

## Database Location

- **Development**: `prisma/care_plans.db`
- **Production**: In the app's user data directory (varies by OS)

## PDF Storage Location

PDFs are stored in the app's user data directory:
- **macOS**: `~/Library/Application Support/Care Plan Calculator/pdfs/`
- **Windows**: `%APPDATA%/Care Plan Calculator/pdfs/`
- **Linux**: `~/.config/Care Plan Calculator/pdfs/`

