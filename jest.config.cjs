module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.js$': 'babel-jest',
  },
  // jsdom's HTML parser ships as ES modules, which Jest can't require as they are.
  transformIgnorePatterns: ['/node_modules/(?!(parse5|entities)/)'],
  setupFilesAfterEnv: ['<rootDir>/tests/setupTests.js'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js', 'parser.js', 'main.js'],
  coverageThreshold: {
    global: {
      lines: 90,
      statements: 85,
      functions: 85,
      branches: 80,
    },
  },
};
