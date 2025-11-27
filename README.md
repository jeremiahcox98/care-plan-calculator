# Care Plan Calculator

A local-first desktop application for managing patient care plans, calculating pricing, and generating PDF reports. Built with Electron, React, and SQLite.

## Features

- **Patient Management**: Store patient information and insurance details
- **Insurance Contract System**: Configure insurance contracts with per diem caps, deductibles, coinsurance, and copays
- **Smart Insurance Math**: Automatic calculation of insurance payments, deductibles, and patient responsibility
- **Care Plan Builder**: Create custom care plans with multiple services and visit day assignments
- **Per-Visit Breakdown**: See detailed calculations for each visit day with expandable details
- **Financial Transparency**: Complete breakdown showing covered/uncovered amounts, deductible usage, coinsurance, and insurance payments
- **Pricing Calculator**: Automatic calculation of total cost, monthly payments, and one-time payment options
- **PDF Generation**: Generate professional care plan PDFs with full insurance breakdown
- **Service Administration**: Manage service prices and coverage settings
- **Insurance Contract Admin**: Configure insurance contracts and service coverage
- **Local Storage**: All data stored locally in SQLite database - no internet required
- **Offline-First**: Fully functional without internet connection

## Tech Stack

- **Electron**: Desktop application framework
- **React**: UI framework
- **TypeScript**: Type-safe development
- **SQLite + Prisma**: Local database with type-safe ORM
- **pdfmake**: PDF generation
- **Vite**: Build tool and dev server

## Prerequisites

- Node.js 18+ and npm
- Git (for cloning)

## Installation

1. **Navigate to the project directory**:
   ```bash
   cd care-plan-calculator
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up the database**:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```
   
   This creates the SQLite database at `prisma/care_plans.db`.

4. **Initialize default services**:
   The app will automatically initialize default services on first run when you start the application.

## Development

### Running in Development Mode

```bash
npm run dev
```

This will:
- Start the Vite dev server for React (http://localhost:5173)
- Launch the Electron app
- Enable hot-reload for React components

### Building for Production

```bash
npm run build
```

This compiles both the React app and Electron main process.

### Creating Installers

**For Windows:**
```bash
npm run package:win
```

**For macOS:**
```bash
npm run package:mac
```

**For both platforms:**
```bash
npm run package
```

Installers will be created in the `release/` directory.

## Running Tests

```bash
npm test
```

Tests are located in the `tests/` directory and cover the calculation engine.

## Project Structure

```
care-plan-calculator/
├── electron/           # Electron main process
│   ├── main.ts        # Main Electron process
│   ├── preload.ts     # Preload script for IPC
│   ├── calculations.ts # Pricing calculation engine
│   └── pdf-generator.ts # PDF generation
├── src/               # React application
│   ├── components/    # React components
│   ├── pages/         # Page components
│   └── main.tsx       # React entry point
├── prisma/            # Database schema and migrations
│   └── schema.prisma  # Prisma schema
├── tests/             # Unit tests
└── dist/              # Built React app (generated)
└── dist-electron/     # Built Electron files (generated)
```

## Usage

### Creating a Care Plan

1. Click "New Care Plan" from the dashboard
2. **Step 1 - Patient Info**: Enter patient name
3. **Step 2 - Insurance**: 
   - Toggle insurance on
   - Select an insurance contract (e.g., BlueCross, Medicare)
   - Enter deductible and OOP max values if contract enables them
4. **Step 3 - Services**: 
   - Select services and quantities
   - Assign each service to a visit day (services on same day are grouped for per diem cap)
5. **Step 4 - Summary**: 
   - Review per-visit breakdowns (expandable)
   - See complete financial transparency
   - Review payment options
   - Create the care plan

A PDF will be automatically generated with full insurance calculations.

### Configuring Insurance Contracts

1. Navigate to "Insurance Contracts" in the sidebar
2. Click "New Contract"
3. Enter contract details:
   - Name (e.g., "BlueCross")
   - Per Diem Cap (e.g., $60)
   - Coinsurance % (e.g., 20 for 20% patient responsibility)
   - Copay Amount (if using copays instead of coinsurance)
   - Enable/disable deductible tracking
   - Select which services are covered
4. Click "Create Contract"

Contracts can be edited or deleted at any time.

### Managing Services

1. Navigate to "Admin Panel"
2. Click "Edit" on any service
3. Update the name, price, or coverage status
4. Click "Save"

### Viewing Care Plans

All care plans are listed on the dashboard with:
- Patient name
- Insurance status
- Total cost
- Monthly payment amount
- One-time payment amount
- Creation date

## Default Services

The app comes with these default services:

| Service | Default Price | Covered |
|---------|--------------|---------|
| Chiropractic Adjustment | $60 | Yes |
| Myofascial Release | $30 | Yes |
| Extraspinal Adjustment | $40 | Yes |
| Roller Table | $20 | Yes |
| K-Laser | $55 | No |
| Dry Needling | $55 | No |
| Cervical Decompression | $45 | No |
| Lumbar Decompression | $90 | No |

## Pricing Calculation

### Insurance Calculation (when contract selected)

For each visit day:
1. Calculate covered amount = sum of covered services
2. Apply per diem cap if present: `covered = min(covered, per_diem_cap)`
3. Apply deductible: Patient pays until deductible met
4. Apply coinsurance/copay: After deductible, patient pays coinsurance % or copay
5. Insurance pays remainder

### Payment Options

**Monthly Plan (3 months):**
```
monthly_payment = (uncovered_total * 0.9 + patient_responsibility) / 3
```

**Pay-in-Full:**
```
one_time_payment = uncovered_total * 0.8 + patient_responsibility
```

Where `patient_responsibility` includes:
- Deductible used
- Coinsurance paid
- Copays paid
- Uncovered services (100%)

## Database

The SQLite database is stored at:
- **Development**: `prisma/care_plans.db`
- **Production**: In the app's user data directory

### Database Schema

- **Patient**: Patient information and insurance details
- **Service**: Service definitions with prices and coverage
- **CarePlan**: Care plan records with pricing
- **CarePlanItem**: Individual service items in a care plan

## PDF Generation

PDFs are automatically generated when a care plan is created and saved to:
- **Development**: App's user data directory
- **Production**: App's user data directory (accessible via system file manager)

PDFs include:
- Clinic information (customizable in code)
- Patient information
- Insurance summary
- Services list
- Pricing summary

## Security & Privacy

- All data is stored locally on your machine
- No internet connection required
- No data is sent to external servers
- SQLite database can be encrypted (Phase 2 feature)

## Troubleshooting

### Database Issues

If you encounter database errors:
```bash
npm run prisma:generate
npm run prisma:migrate
```

### Build Issues

Clear build artifacts and rebuild:
```bash
rm -rf dist dist-electron node_modules/.vite
npm install
npm run build
```

### PDF Generation Issues

Ensure the app has write permissions to the user data directory.

## Future Features (Phase 2)

- Automatic insurance deductible and OOP tracking
- User login system (doctor vs CA)
- Data backup/export to USB
- Multi-office sync (optional, still private)
- SQLite encryption

## License

MIT

## Support

For issues or questions, please check the code comments or create an issue in the repository.

