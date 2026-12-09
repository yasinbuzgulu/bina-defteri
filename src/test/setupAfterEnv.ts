import { configure } from '@testing-library/react-native';

import { runTestCleanups, setBackend } from './backend';

configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  jest.useRealTimers();
  runTestCleanups();
  jest.restoreAllMocks();
  setBackend(null);
});
