import AsyncStorage from '@react-native-async-storage/async-storage';

import { mergeRecent, RECENT_EMAILS_KEY, getRecentEmails, rememberEmail } from '../recentEmails';

describe('son kullanılan e-postalar (TF-03)', () => {
  it('en yeni başta, tekrar yok, en çok 3', () => {
    expect(mergeRecent(['a@x.co', 'b@x.co', 'c@x.co'], 'b@x.co')).toEqual([
      'b@x.co',
      'a@x.co',
      'c@x.co',
    ]);
    expect(mergeRecent(['a@x.co', 'b@x.co', 'c@x.co'], 'd@x.co')).toEqual([
      'd@x.co',
      'a@x.co',
      'b@x.co',
    ]);
  });

  it('küçük harfe çevirir; demo hesabı hatırlanmaz', () => {
    expect(mergeRecent([], ' Ali@X.co ')).toEqual(['ali@x.co']);
    expect(mergeRecent(['a@x.co'], 'demo@binadefteri.app')).toEqual(['a@x.co']);
  });

  it('cihazda saklar ve okur; bozuk kayıtta boş liste', async () => {
    await AsyncStorage.clear();
    await rememberEmail('a@x.co');
    await rememberEmail('b@x.co');
    expect(await getRecentEmails()).toEqual(['b@x.co', 'a@x.co']);
    await AsyncStorage.setItem(RECENT_EMAILS_KEY, '{bozuk');
    expect(await getRecentEmails()).toEqual([]);
  });
});
