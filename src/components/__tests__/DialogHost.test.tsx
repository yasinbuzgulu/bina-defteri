import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { tr } from '@/i18n/tr';
import { openDialog } from '@/lib/dialogStore';
import { ThemeProvider } from '@/theme';

import { DialogHost } from '../DialogHost';

const host = () =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ThemeProvider>
        <DialogHost />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

describe('Uygulama içi seçim penceresi (Android)', () => {
  it('dörtten fazla seçeneğin hepsini gösterir ve seçileni çalıştırır', async () => {
    await host();
    const chosen = jest.fn();
    const labels = ['Bir', 'İki', 'Üç', 'Dört', 'Beş'];
    await act(async () =>
      openDialog({
        kind: 'actions',
        title: 'Seçin',
        actions: labels.map((label) => ({ label, onPress: () => chosen(label) })),
      }),
    );
    const dialog = screen.getByTestId('dialog');
    for (const l of [...labels, tr.common.cancel]) expect(within(dialog).getByText(l)).toBeTruthy();
    await act(async () => fireEvent.press(within(dialog).getByText('Dört')));
    expect(chosen).toHaveBeenCalledWith('Dört');
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('Vazgeç hiçbir seçeneği çalıştırmadan kapatır', async () => {
    await host();
    const chosen = jest.fn();
    await act(async () =>
      openDialog({ kind: 'actions', title: 'Seçin', actions: [{ label: 'Bir', onPress: chosen }] }),
    );
    await act(async () => fireEvent.press(screen.getByText(tr.common.cancel)));
    expect(chosen).not.toHaveBeenCalled();
    expect(screen.queryByTestId('dialog')).toBeNull();
  });

  it('metin sorusunda yazılanı gönderir, boşsa varsayılanı', async () => {
    await host();
    const submit = jest.fn();
    const ask = () =>
      openDialog({
        kind: 'text',
        title: 'Ret nedeni',
        message: 'Sakine gösterilir',
        confirmLabel: 'Reddet',
        fallback: 'Dekont okunamadı',
        onSubmit: submit,
      });
    await act(async () => ask());
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText('Ret nedeni'), '  Tutar eksik  '),
    );
    await act(async () => fireEvent.press(screen.getByText('Reddet')));
    expect(submit).toHaveBeenLastCalledWith('Tutar eksik');

    await act(async () => ask());
    await act(async () => fireEvent.press(screen.getByText('Reddet')));
    expect(submit).toHaveBeenLastCalledWith('Dekont okunamadı');
  });
});
