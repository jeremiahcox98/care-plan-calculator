module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: [
    'electron/calculations.ts',
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
  ],
};

