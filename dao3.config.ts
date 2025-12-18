import type { IDao3Config } from 'vite-plugin-arenapro-script';

export default {
  bundles: {
    ['index']: {
      client: { entry: 'index.ts' },
      server: { entry: 'elements.ts' },
      enable: true,
    },
    // bundle: {
    //   client: { entry: 'app.tsx' },
    //   server: { entry: 'App.ts' },
    //   enable: true,
    // },
  },
} as IDao3Config;
