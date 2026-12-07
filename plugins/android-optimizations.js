const { withGradleProperties } = require('@expo/config-plugins');

const properties = {
  'expo.gif.enabled': 'false',
  'expo.webp.enabled': 'false',
  'expo.useLegacyPackaging': 'false',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
  'android.enableBundleCompression': 'true',
  'reactNativeArchitectures': 'arm64-v8a',
};

module.exports = config =>
  withGradleProperties(config, config => {
    for (const [key, value] of Object.entries(properties)) {
      const existing = config.modResults.find(property => property.key === key);

      if (existing) {
        existing.value = value;
      } else {
        config.modResults.push({
          type: 'property',
          key,
          value,
        });
      }
    }

    return config;
  });