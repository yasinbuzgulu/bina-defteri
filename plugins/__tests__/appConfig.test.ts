import appJson from '../../app.json';

describe('Uygulama ayarı', () => {
  it('iPad desteklenir; yalnız dikey olduğu için tam ekran istenir (yoksa Apple derlemeyi reddeder)', () => {
    const { ios, orientation } = appJson.expo;
    expect(ios.supportsTablet).toBe(true);
    expect(orientation).toBe('portrait');
    expect(ios.requireFullScreen).toBe(true);
  });
});
