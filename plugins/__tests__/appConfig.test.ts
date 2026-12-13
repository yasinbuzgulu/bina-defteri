// Yerel .env.local başka bir Supabase projesine işaret edince derleme ona bağlanıyordu (HATALAR, 13 Ara).
// eslint-disable-next-line @typescript-eslint/no-require-imports -- app.config.js CommonJS
const appConfig = require('../../app.config.js');

const build = (url?: string) => {
  if (url === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  else process.env.EXPO_PUBLIC_SUPABASE_URL = url;
  return appConfig({ config: { name: 'Bina Defteri', android: {} } });
};

describe('Derleme ayarı: Supabase adresi', () => {
  const saved = process.env.EXPO_PUBLIC_SUPABASE_URL;
  afterAll(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = saved;
  });

  it('Frankfurt projesiyle derlenir', () => {
    expect(build('https://ymsvhjrecyfnoibihmef.supabase.co').name).toBe('Bina Defteri');
  });

  it('başka bir Supabase projesiyle derleme durur', () => {
    expect(() => build('https://ceppxejuldizszbdrsqp.supabase.co')).toThrow(/Frankfurt/);
  });

  it('test adresleri ve ayarsız derleme (CI) serbest', () => {
    expect(() => build('https://e2e.supabase.test')).not.toThrow();
    expect(() => build(undefined)).not.toThrow();
  });
});
