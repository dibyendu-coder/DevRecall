import { runtime } from './runtime.js';
import { buildServer } from './server.js';

async function main() {
  const { config, service, allowWrites } = runtime(process.env);
  const app = buildServer(config, true, service, allowWrites);
  const shutdown = async () => {
    try {
      await app.close();
    } catch {
      app.log.error('API shutdown failed');
      process.exitCode = 1;
    }
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  await app.listen({ host: config.host, port: config.port });
}

main().catch(() => {
  console.error('API startup failed. Run devrecall doctor. Check HOST, PORT and the selected local or Geniffy provider.');
  process.exitCode = 1;
});
