import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { ActionSheetIOS, Alert, Platform, type AlertButton } from 'react-native';

import { tr } from '@/i18n/tr';
import * as dialogStore from '@/lib/dialogStore';

type Sheet = { title?: string; message?: string; options: string[] };

// Aynı ekran testi iOS'ta yerel menüyü, Android'de uygulama içi pencereyi (DialogHost) sürer.
export function captureDialogs() {
  const android = Platform.OS === 'android';
  const sheet = android
    ? jest.spyOn(dialogStore, 'openDialog')
    : jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => undefined);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const prompt = android ? sheet : jest.spyOn(Alert, 'prompt').mockImplementation(() => undefined);

  const pressInDialog = async (label: string) => {
    const dialog = screen.queryByTestId('dialog');
    if (!dialog) throw new Error('Pencere açılmadı');
    const target = within(dialog).queryByRole('button', { name: label });
    if (!target) throw new Error(`Pencerede "${label}" yok`);
    await act(async () => fireEvent.press(target));
  };

  return {
    lastSheet(): Sheet {
      const call = sheet.mock.lastCall;
      if (!call) throw new Error('Eylem menüsü açılmadı');
      if (!android) return call[0] as Sheet;
      const d = call[0] as dialogStore.DialogRequest;
      if (d.kind !== 'actions') throw new Error('Açılan pencere menü değil');
      return {
        title: d.title,
        message: d.message,
        options: [...d.actions.map((a) => a.label), tr.common.cancel],
      };
    },
    async chooseSheet(label: string) {
      if (android) return pressInDialog(label);
      const call = (sheet as jest.SpyInstance).mock.lastCall;
      if (!call) throw new Error('Eylem menüsü açılmadı');
      const i = call[0].options.indexOf(label);
      if (i < 0) throw new Error(`Menüde "${label}" yok: ${call[0].options.join(', ')}`);
      await act(async () => call[1](i));
    },
    async answerPrompt(text: string, button: string) {
      if (android) {
        const dialog = screen.getByTestId('dialog');
        await act(async () =>
          fireEvent.changeText(within(dialog).getByTestId('dialog-input'), text),
        );
        return pressInDialog(button);
      }
      const call = (prompt as jest.SpyInstance).mock.lastCall;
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
