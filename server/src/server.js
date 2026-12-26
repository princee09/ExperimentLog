import 'dotenv/config';
import createApp from './app.js';
import connectDB from './config/db.js';
import { loadConfig } from './config/env.js';

async function startServer() {
  const config = loadConfig();
  await connectDB(config.mongoUri);
  const app = createApp(config);
  const server = app.listen(config.port, () => {
    console.log(`ExperimentLog API listening on port ${config.port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Closing HTTP server.`);
    server.close(() => process.exit(0));
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exitCode = 1;
});
