import {defineConfig, type Plugin} from 'vite';
import {buildPatchedRuntime} from './scripts/runtime-patches.ts';
import {RUNTIME_PATH} from './src/runtime-source.ts';

/** Serves (dev) and emits (build) the patched training runtime at RUNTIME_PATH. */
function f2lRuntime(): Plugin {
  return {
    name: 'f2l-runtime',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.split('?')[0].endsWith(`/${RUNTIME_PATH}`)) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(buildPatchedRuntime());
      });
    },
    generateBundle() {
      this.emitFile({type: 'asset', fileName: RUNTIME_PATH, source: buildPatchedRuntime()});
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [f2lRuntime()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
