// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettier,
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'expo-router',
              importNames: ['Redirect'],
              message:
                "Redirect her çizimde yeniden yönlendirir; '@/components' içindeki Navigate'i kullanın.",
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'web/*', 'supabase/functions/*', 'coverage/*'],
  },
]);
