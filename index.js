import { app } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './db.js';

try {
  await connectDatabase();
  app.listen(config.port, () => {
    console.log(`Bookstore API listening on http://localhost:${config.port}`);
  });
} catch (error) {
  console.error('Could not start the API:', error.message);
  process.exitCode = 1;
}
