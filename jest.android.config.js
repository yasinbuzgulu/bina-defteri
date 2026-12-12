// Aynı ekran testleri Android platformunda da koşar: iOS'a özgü bir dal Android'i bozmasın.
const { jest: base } = require('./package.json');

module.exports = { ...base, preset: 'jest-expo/android', coverageThreshold: undefined };
