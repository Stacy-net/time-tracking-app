import baseConfig from '@time-tracking-app/eslint-config/base';

export default [
  ...baseConfig,
  {
    ignores: ['generated/**', 'dist/**'],
  },
];
