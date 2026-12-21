const mongoose = require('mongoose');
const net = require('net');
const env = require('./env');

/**
 * Verifies TCP reachability of local MongoDB before invoking Mongoose connect.
 */
const verifyLocalMongoReachable = (uri) => {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(uri);
    } catch {
      return reject(new Error(`Invalid MONGODB_URI format: ${uri}`));
    }
    const host = parsed.hostname || '127.0.0.1';
    const port = Number(parsed.port) || 27017;

    const socket = new net.Socket();
    socket.setTimeout(4000);

    socket.on('connect', () => {
      socket.destroy();
      resolve({ host, port });
    });

    socket.on('timeout', () => {
      socket.destroy();
      reject(
        new Error(
          `Connection timed out reaching local MongoDB at ${host}:${port}. Ensure MongoDB Community Server is running (Windows: "net start MongoDB").`
        )
      );
    });

    socket.on('error', (err) => {
      socket.destroy();
      reject(
        new Error(
          `Local MongoDB server is not reachable at ${host}:${port} (${err.message}). Start MongoDB Community Server before starting ProjectHub.`
        )
      );
    });

    socket.connect(port, host);
  });
};

let supportsTransactions = false;

const detectTransactionSupport = async () => {
  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }
  return supportsTransactions;
};

const connectDB = async () => {
  const isSrvUri = env.mongodbUri.startsWith('mongodb+srv://');
  if (!isSrvUri) {
    await verifyLocalMongoReachable(env.mongodbUri);
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: isSrvUri ? 10000 : 5000,
    ...(isSrvUri ? {} : { family: 4 }),
  });

  await detectTransactionSupport();

  console.log(
    `[MongoDB] Connected to ${isSrvUri ? 'remote' : 'local'} server: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name} (transactions: ${
      supportsTransactions ? 'enabled (replica set)' : 'standalone mode'
    })`
  );

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from local MongoDB server.');
  });

  return conn;
};

const isTransactionSupported = () => supportsTransactions;

module.exports = {
  connectDB,
  isTransactionSupported,
};
