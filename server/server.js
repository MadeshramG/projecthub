const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

const startServer = async () => {
  try {
    await connectDB();
    const server = app.listen(env.port, () => {
      console.log(`[Server] ProjectHub API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    process.on('unhandledRejection', (err) => {
      console.error('[Unhandled Rejection]', err);
      server.close(() => process.exit(1));
    });
  } catch (err) {
    console.error('============================================================');
    console.error('[STARTUP FAILED] Could not connect to local MongoDB server.');
    console.error(`Details: ${err.message}`);
    console.error('Ensure MongoDB Community Server is installed and running:');
    console.error('  Windows (Admin PowerShell): net start MongoDB');
    console.error('  Expected URI: mongodb://127.0.0.1:27017/projecthub_db');
    console.error('============================================================');
    process.exit(1);
  }
};

startServer();
