/* Ekran testleri: test çerçevesi yüklendikten sonra çalışan ortak kurulum. */
import { configure } from '@testing-library/react-native';

import { runTestCleanups, setBackend } from './backend';

// Veri sahte sunucudan gelir; findBy/waitFor için makul bekleme süresi.
configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  // renderRouter sahte zamanlayıcı açar; bir sonraki teste sızmasın.
  jest.useRealTimers();
  runTestCleanups();
  jest.restoreAllMocks();
  setBackend(null);
});
