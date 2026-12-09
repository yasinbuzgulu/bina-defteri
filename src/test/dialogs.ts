import { act } from '@testing-library/react-native';
import { ActionSheetIOS, Alert, type AlertButton } from 'react-native';

export function captureDialogs() {
  const sheet = jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementation(() => undefined);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const prompt = jest.spyOn(Alert, 'prompt').mockImplementation(() => undefined);

  return {
    lastSheet() {
      const call = sheet.mock.lastCall;
      if (!call) throw new Error('Eylem menüsü açılmadı');
      return call[0];
    },
    async chooseSheet(label: string) {
      const call = sheet.mock.lastCall;
      if (!call) throw new Error('Eylem menüsü açılmadı');
      const i = call[0].options.indexOf(label);
      if (i < 0) throw new Error(`Menüde "${label}" yok: ${call[0].options.join(', ')}`);
      await act(async () => call[1](i));
    },
    async answerPrompt(text: string, button: string) {
      const call = prompt.mock.lastCall;
      if (!call) throw new Error('Metin sorusu açılmadı');
      const b = (call[2] as AlertButton[]).find((x) => x.text === button);
      if (!b) throw new Error(`Soruda "${button}" düğmesi yok`);
      await act(async () => (b.onPress as (t: string) => void)?.(text));
    },
    async pressAlert(button: string) {
      const call = alert.mock.lastCall;
      if (!call) throw new Error('Uyarı açılmadı');
      const b = (call[2] ?? []).find((x) => x.text === button);
      if (!b) throw new Error(`Uyarıda "${button}" düğmesi yok`);
      await act(async () => b.onPress?.());
    },
    sheet,
    alert,
    prompt,
  };
}
