/* Ekran testleri: test çerçevesi yüklendikten sonra çalışan ortak kurulum. */
import { configure } from '@testing-library/react-native';

import { setBackend } from './backend';
import { cleanupScreens } from './render';

// Veri sahte sunucudan gelir; findBy/waitFor için makul bekleme süresi.
configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  // renderRouter sahte zamanlayıcı açar; bir sonraki teste sızmasın.
  jest.useRealTimers();
  cleanupScreens();
  jest.restoreAllMocks();
  setBackend(null);
});
