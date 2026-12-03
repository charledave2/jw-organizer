const { withAndroidStyles } = require('expo/config-plugins');

module.exports = function withMaterialPickerTheme(config) {
  return withAndroidStyles(config, (config) => {
    const theme = config.modResults.resources.style?.find((style) => style.$.name === 'AppTheme');
    if (!theme) throw new Error('The Android AppTheme is required for Material date and time pickers.');
    theme.$.parent = 'Theme.Material3.DayNight.NoActionBar';
    return config;
  });
};
