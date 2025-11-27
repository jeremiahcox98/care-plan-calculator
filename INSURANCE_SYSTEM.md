# Insurance Contract System Documentation

## Overview

The Care Plan Calculator now includes a comprehensive insurance contract system that handles per diem caps, deductibles, coinsurance, copays, and out-of-pocket maximums.

## Features

### 1. Insurance Contract Configuration (Admin > Insurance Contracts)

Configure insurance contracts with:
- **Contract Name**: e.g., "BlueCross", "Medicare"
- **Per Diem Cap**: Maximum covered amount per visit day (e.g., $60)
- **Coinsurance %**: Patient responsibility percentage after deductible (e.g., 20%)
- **Copay Amount**: Flat dollar amount per visit (alternative to coinsurance)
- **Deductible Enabled**: Toggle to enable/disable deductible tracking
- **Covered Services**: Checkbox list to select which services are covered

### 2. Insurance Calculation Engine

The system automatically calculates:

#### Per Visit Day:
1. **Covered Amount**: Sum of covered services for that day
2. **Apply Per Diem Cap**: If covered amount > cap, use cap amount
3. **Deductible Application**: Patient pays until deductible is met
4. **Coinsurance/Copay**: After deductible, apply coinsurance % or copay
5. **Insurance Payment**: Remaining amount paid by insurance

#### Uncovered Services:
- Patient always pays 100% of uncovered services

### 3. Financial Transparency

Every care plan shows a complete breakdown:
- Covered Service Total
- Uncovered Service Total
- Deductible Used in Plan
- Coinsurance Paid
- Copays Paid
- Insurance Paid
- **Patient Total Responsibility**

### 4. Per-Visit Breakdown

In the summary view, each visit day shows:
- Services used that day
- Coverage calculations
- Who pays what (patient vs insurance)
- Expandable details for full transparency

### 5. Payment Options

Calculated based on:
- **Monthly Payment (3 months)**: `(uncovered_total * 0.9 + patient_responsibility) / 3`
- **One-Time Payment**: `uncovered_total * 0.8 + patient_responsibility`

## Usage Example: BlueCross Contract

1. **Create Contract** (Admin > Insurance Contracts):
   - Name: "BlueCross"
   - Per Diem Cap: $60
   - Coinsurance: 20%
   - Deductible Enabled: Yes
   - Select covered services (e.g., Chiropractic Adjustment, Myofascial Release)

2. **Create Care Plan**:
   - Step 1: Enter patient name
   - Step 2: Select "BlueCross" contract, enter deductible ($500), OOP max ($2000)
   - Step 3: Select services and assign visit days
   - Step 4: Review full breakdown with per-visit details

3. **View Results**:
   - See per-visit calculations
   - Track deductible progress
   - View complete financial transparency
   - PDF includes all calculations

## Database Schema

### InsuranceContract
- Stores contract-level settings (per diem cap, coinsurance, etc.)

### InsuranceContractService
- Many-to-many relationship between contracts and services
- Tracks which services are covered by each contract

### CarePlanInsuranceProgress
- Tracks deductible and OOP remaining for each care plan

## Calculation Logic

```
For each visit day:
  1. Calculate covered amount = sum(covered services)
  2. Apply per diem cap: if covered > cap, covered = cap
  3. If deductible not met:
     - Patient pays until deductible satisfied
     - Remaining goes to insurance (or coinsurance if deductible met)
  4. If deductible met:
     - Apply coinsurance: Patient pays covered * coinsurance %
     - Insurance pays covered * (1 - coinsurance %)
  5. Uncovered services: Patient pays 100%
```

## PDF Output

PDFs now include:
- Insurance contract name
- Complete financial transparency table
- Per-visit breakdowns (if applicable)
- Payment options
- Progress tracking (deductible/OOP remaining)

