// Simplified Tamagui config for web compatibility
try {
  const { config } = require('@tamagui/config/v3');
  const { createTamagui } = require('tamagui');
  module.exports = createTamagui(config);
} catch (error) {
  console.warn('Tamagui config error, using fallback:', error);
  // Fallback minimal config
  module.exports = {
    tokens: {},
    themes: {},
    media: {},
  };
}

