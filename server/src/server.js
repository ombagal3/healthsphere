import app from './app.js';
import { config } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { initScheduledJobs } from './jobs/scheduledJobs.js';
import { seedDatabaseIfEmpty } from './scripts/seed.js';

const startServer = async () => {
  try {
    await connectDatabase();

    // Auto-seed sample demo data if database is brand new
    await seedDatabaseIfEmpty();

    // Start background cron jobs if enabled
    if (config.enableCronJobs) {
      initScheduledJobs();
    }

    const server = app.listen(config.port, () => {
      console.log(`=======================================================`);
      console.log(`  HealthSphere Platform Server Running!`);
      console.log(`  Port:        ${config.port}`);
      console.log(`  Environment: ${config.nodeEnv}`);
      console.log(`  Client URL:  ${config.clientUrl}`);
      console.log(`  API Base:    http://localhost:${config.port}/api`);
      console.log(`=======================================================`);
    });

    // Graceful shutdown handling
    const shutdown = () => {
      console.log('\n[Server] Gracefully shutting down...');
      server.close(() => {
        console.log('[Server] HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    console.error('[Server] Fatal startup failure:', err);
    process.exit(1);
  }
};

startServer();
