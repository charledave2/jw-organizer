module.exports = ({ config }) => {
  if (process.env.JW_ORGANIZER_TEST_BUILD !== '1') return config;

  return {
    ...config,
    name: 'JW Organizer Test',
    scheme: 'jworganizer-test',
    android: { ...config.android, package: 'com.charledave.jworganizer.test' },
    extra: { ...config.extra, workspaceTestBuild: true },
  };
};
