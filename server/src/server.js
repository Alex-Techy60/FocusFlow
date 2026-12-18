import { env, validateEnv } from './config/env.js';
import { connectDatabase } from './config/db.js';
import app from './app.js';

async function start() {
  try {
    validateEnv();
  } catch (err) {
    console.error('Failed to start FocusFlow server:', err.message);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`FocusFlow API server listening on http://localhost:${env.port}`);
  });

  try {
    await connectDatabase();
  } catch (err) {
    console.error(
      'MongoDB connection failed:',
      err.message,
      '\n-> Check MongoDB Atlas Network Access (IP Whitelist) and MONGODB_URI in server/.env.'
    );
  }
}

start();
