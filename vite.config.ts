import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  base: './',
  // Only the Basic Launch production build hosts the platform bridge.
  plugins:
    mode === 'production'
      ? [
          {
            name: 'sketch-crazygames',
            apply: 'build',
            transformIndexHtml: {
              order: 'post',
              handler: () => [
                {
                  tag: 'script',
                  attrs: {
                    id: 'sar-cg-sdk',
                    async: true,
                    src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
                  },
                  injectTo: 'head-prepend',
                },
              ],
            },
          },
        ]
      : [],
  server: {
    host: '127.0.0.1',
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/design-brief/**',
        '**/qa-local/**',
        '**/scripts/**',
        '**/tests/**',
      ],
    },
  },
}))
