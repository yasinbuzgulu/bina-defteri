import appJson from '../../app.json';

describe('Uygulama ayarı', () => {
  it('iPhone ve iPad, dikey ve yatay, iPad bölünmüş ekran desteklenir', () => {
    const { ios, orientation } = appJson.expo;
    expect(ios.supportsTablet).toBe(true);
    expect(orientation).toBe('default');
    expect('requireFullScreen' in ios && ios.requireFullScreen).toBeFalsy();
  });
});
