# Quick Start Guide

## First Time Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up the database:**
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

3. **Start development:**
   ```bash
   npm run dev
   ```

The app will automatically initialize default services on first run.

## Creating Your First Care Plan

1. Click **"New Care Plan"** from the dashboard
2. Enter patient name
3. (Optional) Toggle insurance and enter details
4. Select services and quantities
5. Review and create

A PDF will be automatically generated!

## Running Tests

```bash
npm test
```

## Building for Production

```bash
npm run build
```

## Creating Installers

**Windows:**
```bash
npm run package:win
```

**macOS:**
```bash
npm run package:mac
```

Installers will be in the `release/` directory.

