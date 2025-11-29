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

## Architecture Overview

- **Local-first desktop app**: Electron packages a React UI with a SQLite database so every patient record, insurance contract, and PDF lives on the practitioner’s machine.
- **Single TypeScript codebase**: Both the Electron main process and the React renderer are written in TypeScript and share utilities when possible.
- **Deterministic pricing engine**: Insurance and pricing math lives in the Electron layer to guarantee consistent results regardless of UI state.

### Electron main process

- Bootstraps the application window, Prisma client, and SQLite database (`electron/main.ts`).
- Registers every database, calculation, and PDF IPC handler via `ipcMain.handle(...)`, so renderer code never touches Node APIs directly.
- Generates PDFs immediately after a care plan is saved and writes the resulting path back to the record.
- Guards lifecycle events (window activation, clean shutdown) and ensures Prisma disconnects gracefully.

### Preload script & IPC bridge

- `electron/preload.ts` exposes a curated `window.electronAPI` object via `contextBridge`.
- Each method (e.g., `createPatient`, `getCarePlans`, `calculateInsurancePricing`) proxies to the matching IPC handler, enabling the renderer to stay sandboxed.
- This pattern keeps the renderer purely TypeScript/React while still accessing local capabilities like the filesystem and database.

### React renderer

- `src/App.tsx` wires React Router routes for the dashboard, wizard, admin panel, insurance contracts, and detail pages.
- Components such as `Dashboard`, `CarePlanWizard`, and `AdminPanel` call the preload API to fetch or mutate data, keeping UI logic declarative.
- Global styles live in `src/App.css` and page‑specific styles live beside each page to make it easy to restyle individual surfaces.

### Prisma + SQLite

- `prisma/schema.prisma` defines normalized models for patients, services, care plans, line items, insurance contracts, and deductible progress.
- `electron/db-config.ts` configures the SQLite file location per environment, and Prisma keeps migrations consistent.
- The database is opened once per process and reused via a singleton to avoid exceeding SQLite’s file‑handle limits.

### Calculation engines

- `electron/calculations.ts` handles the base pricing plan math (covered vs. uncovered totals, monthly and one‑time options).
- `electron/insurance-calculations.ts` adds per-visit logic for deductibles, per diem caps, coinsurance/copay math, and payment projections.
- Both engines return serializable objects so React components can render tables without duplicating business rules.

### PDF generation

- `electron/pdf-generator.ts` consumes the fully populated care plan (patient, services, insurance contract, progress).
- Outputs include clinic branding, transparency tables, and payment plan summaries.
- Paths are stored on the care plan to make “Open PDF” buttons possible even after the session ends.

## IPC Surface

| Channel | Defined in | Purpose |
| --- | --- | --- |
| `initialize-services` | `electron/main.ts` | Ensures default services exist on first launch. |
| `get-services` / `create-service` / `update-service` | `electron/main.ts` | CRUD for the Services catalog. |
| `create-patient` / `get-patients` / `update-patient` / `delete-patient` | `electron/main.ts` | Manage patient demographics and insurance settings. |
| `create-care-plan` / `get-care-plans` / `get-care-plan` / `delete-care-plan` | `electron/main.ts` | Persist care plans, generate PDFs, and list historical records. |
| `get-insurance-contracts` / `create-insurance-contract` / `update-insurance-contract` | `electron/main.ts` | Configure per-plan insurance rules and covered services. |
| `calculate-pricing` | `electron/main.ts` & `electron/calculations.ts` | Simple covered/uncovered math for self-pay plans. |
| `calculate-insurance-pricing` | `electron/main.ts` & `electron/insurance-calculations.ts` | Full insurance flow with per-visit transparency and payment options. |
| `open-pdf` / `show-pdf-in-folder` | `electron/main.ts` | Delegates to the OS to open or reveal generated PDFs. |

The renderer never calls Prisma or filesystem APIs directly—it always invokes these channels through `window.electronAPI`, which keeps the security surface small and testable.

## Data Flow: Creating a Care Plan

1. **User action**: From `Dashboard`, the user clicks “New Care Plan,” which routes to `CarePlanWizard`.
2. **Step 1 – Patient**: The wizard collects patient name and insurance toggle. When submitted, it calls `createPatient` so the record exists before pricing.
3. **Step 2 – Insurance**: If a contract is selected, the wizard fetches it with `getInsuranceContract` so coverage flags and per diem caps are available.
4. **Step 3 – Services**: Services are loaded via `getServices` (after `initialize-services` runs once). Quantities and visit days are edited locally in React state.
5. **Pricing preview**: Whenever services or insurance data change, the wizard calls `calculateInsurancePricing` (or `calculatePricing` for cash plans). The result powers the summary UI.
6. **Persist + PDF**: On submit, the wizard sends `createCarePlan` with patient ID, items, pricing totals, and insurance progress. The Electron handler writes the care plan, spawns the PDF generator, and stores the PDF path back in the record.
7. **Dashboard refresh**: After navigation back to `/`, `getCarePlans` reloads the table so the new entry (and its PDF actions) are visible immediately.

## UI Surface Map

- **Dashboard (`src/pages/Dashboard.tsx`)**: Lists every care plan with insurance badges, totals, PDF shortcuts, and delete actions.
- **Care Plan Wizard (`src/pages/CarePlanWizard.tsx`)**: Four-step builder that orchestrates patient data entry, insurance selection, service configuration, and final review.
- **Admin Panel (`src/pages/AdminPanel.tsx`)**: Edits service names, default prices, and coverage flags to keep catalogs current without touching the database directly.
- **Insurance Contracts (`src/pages/InsuranceContracts.tsx`)**: CRUD UI for per-diem caps, deductibles, coinsurance, copays, and covered service mappings.
- **Care Plan Detail (`src/pages/CarePlanDetail.tsx`)**: Read-only view that surfaces visit-level breakdowns, pricing math, insurance progress, and PDF status for a single plan.

## Database Cheatsheet

| Model | Purpose |
| --- | --- |
| `Patient` | Core demographics plus insurance-level deductibles and OOP maximums. |
| `Service` | Catalog of billable services with default prices and coverage defaults. |
| `CarePlan` | Header record containing totals, payment plans, insurance contract link, and PDF path. |
| `CarePlanItem` | Line items tied to a care plan, including visit-day assignments for per-diem grouping. |
| `InsuranceContract` | Stores per diem caps, coinsurance percentage, copay amounts, and toggle for deductible tracking. |
| `InsuranceContractService` | Junction table mapping contracts to services with per-service coverage flags. |
| `CarePlanInsuranceProgress` | Persists deductible/OOP remaining figures at the time the plan was created. |

Refer to `prisma/schema.prisma` for exact fields and relationships.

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

