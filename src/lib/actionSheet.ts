import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { tr } from '@/i18n/tr';

import { openDialog, type SheetAction } from './dialogStore';

export function showActions(title: string, actions: SheetAction[], message?: string) {
  if (Platform.OS === 'ios') {
    const destructiveButtonIndex = actions
      .map((a, i) => (a.destructive ? i : -1))
      .filter((i) => i >= 0);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        message,
        options: [...actions.map((a) => a.label), tr.common.cancel],
        cancelButtonIndex: actions.length,
        destructiveButtonIndex,
      },
      (i) => {
        if (i < actions.length) actions[i].onPress();
      },
    );
    return;
  }
  if (Platform.OS === 'web') {
    const choice = window.prompt(
      `${title}\n${actions.map((a, i) => `${i + 1}) ${a.label}`).join('\n')}`,
      '1',
    );
    const idx = Number(choice) - 1;
    if (actions[idx]) actions[idx].onPress();
    return;
  }
  openDialog({ kind: 'actions', title, message, actions });
}

export function confirm(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  destructive = true,
) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: tr.common.cancel, style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

export function askText(
  title: string,
  message: string,
  confirmLabel: string,
  fallback: string,
  onSubmit: (t: string) => void,
) {
  if (Platform.OS === 'ios') {
    Alert.prompt(
      title,
      message,
      [
        { text: tr.common.cancel, style: 'cancel' },
        {
          text: confirmLabel,
          style: 'destructive',
          onPress: (t?: string) => onSubmit((t ?? '').trim() || fallback),
        },
      ],
      'plain-text',
    );
    return;
  }
  if (Platform.OS === 'web') {
    const t = window.prompt(`${title}\n${message}`, fallback);
    if (t !== null) onSubmit(t.trim() || fallback);
    return;
  }
  openDialog({ kind: 'text', title, message, confirmLabel, fallback, onSubmit });
}
