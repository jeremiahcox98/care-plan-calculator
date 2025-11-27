#!/bin/bash

echo "Setting up Care Plan Calculator..."

# Install dependencies
echo "Installing dependencies..."
npm install

# Generate Prisma client
echo "Generating Prisma client..."
npm run prisma:generate

# Run migrations
echo "Running database migrations..."
npm run prisma:migrate

echo "Setup complete!"
echo ""
echo "To start development:"
echo "  npm run dev"
echo ""
echo "To build for production:"
echo "  npm run build"
echo ""
echo "To create installers:"
echo "  npm run package:win   (Windows)"
echo "  npm run package:mac   (macOS)"

