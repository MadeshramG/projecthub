const mongoose = require('mongoose');
const { isTransactionSupported } = require('../config/db');

/**
 * Executes work inside a MongoDB transaction when the local deployment supports
 * replica-set transactions, and falls back cleanly on standalone MongoDB instances.
 */
const runWithTransaction = async (work) => {
  if (!isTransactionSupported()) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const result = await work(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

module.exports = { runWithTransaction };
