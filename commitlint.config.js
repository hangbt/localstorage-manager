export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Enforce short, readable subjects
    'subject-max-length': [2, 'always', 100],
  },
};
