import { env, validateEnv } from './config/env.js';
import { connectDatabase } from './config/db.js';
import app from './app.js';

async function start() {
  try {
    validateEnv();
    await connectDatabase();
    app.listen(env.port, () => {
      console.log(`FocusFlow API server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start FocusFlow server:', err.message);
    process.exit(1);
  }
}

start();
