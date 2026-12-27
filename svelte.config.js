import adapter from '@sveltejs/adapter-static';
import { env } from 'node:process';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter(),
    paths: { base: env.BASE_PATH || '', relative: false },
    typescript: {
      config: (config) => {
        config.include?.push('../server/**/*.ts');
        return config;
      },
    },
  },
};

export default config;
