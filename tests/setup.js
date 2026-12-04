// Set env vars BEFORE any modules are required by tests
process.env.MONGODB_URI = 'mongodb://localhost:27017/test'; // Placeholder, will be overwritten by memory server
process.env.JWT_SECRET = 'test_secret';
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'silent';

import mongoose from 'mongoose';
import { jest } from '@jest/globals';

// Pre-register Admin model for backward compatibility in mocked tests
if (!mongoose.models.Admin) {
  const adminSchema = new mongoose.Schema({}, { strict: false });
  mongoose.model('Admin', adminSchema);
}

// Increase timeout for global hooks (especially for slow teardowns on CI/large runs)
jest.setTimeout(300000);

beforeAll(async () => {
  const uri = process.env.GLOBAL_MONGO_URI;

  if (!uri) {
      console.warn('GLOBAL_MONGO_URI is not set. Ensure globalSetup is configured.');
      return;
  }

  // Isolate each Jest worker to its own database so parallel workers never collide
  const workerId = process.env.JEST_WORKER_ID || '1';
  const workerUri = uri.replace(
    /^(mongodb(?:\+srv)?:\/\/[^/?]+)(?:\/[^?]*)?(.*)$/,
    `$1/pahadigo_test_w${workerId}$2`
  );

  // Ensure we are not using the real DB
  process.env.MONGODB_URI = workerUri;

  if (mongoose.connection.readyState === 0) {
      await mongoose.connect(workerUri);
  }
});

afterAll(async () => {
  try {
    await mongoose.disconnect();
  } catch {
    // ignore
  }
  if (typeof global.gc === 'function') {
    global.gc();
  }
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      const collection = collections[key];
      await collection.deleteMany();
    }
  }
});

// Suppress surgical noisy logs to keep test output clean
const LOG_FILTER_KEY = Symbol.for('pahadigo.testLogFilterInstalled');

const errorNoise = [
  'SMTP credentials or host missing',
  'Different login method',
  'error:',
  'Error:',
  'ERROR:',
  'Account uses a different login method',
  'Internal Error',
  'Seeding failed:',
  'Error seeding locations:',
  'Drop Failed',
  'Crashed'
];

const logNoise = [
  'successfully',
  'Successfully',
  '[NotificationService]',
  'Location Seeder Completed'
];

const warnNoise = [
  '[CACHE] Upstash Redis credentials not found',
  '[CACHE] Redis credentials not found',
  '[IndexNow]'
];

const wrapConsoleMethod = (methodName, noisePatterns) => {
  const current = console[methodName];
  if (current?.__pahadigoWrapped) return;
  const wrapped = (...args) => {
    const combinedMsg = args.map(arg => String(arg)).join(' ');
    if (noisePatterns.some(n => combinedMsg.includes(n))) return;
    return current(...args);
  };
  wrapped.__pahadigoWrapped = true;
  console[methodName] = wrapped;
};

wrapConsoleMethod('error', errorNoise);
wrapConsoleMethod('log', logNoise);
wrapConsoleMethod('warn', warnNoise);

// Suppress known expected Pino logger noise without nesting closures across --runInBand VM realms
if (!globalThis[LOG_FILTER_KEY]) {
  globalThis[LOG_FILTER_KEY] = true;

  const originalStdoutWrite = process.stdout.write.bind(process.stdout);
  const originalStderrWrite = process.stderr.write.bind(process.stderr);

  const suppressedLogPatterns = [
    '[SOSController]',
    '[ChatController]',
    '[QueueService]',
    '[AuthEvents] OTP email sending failed',
    '[CACHE] Redis credentials not found',
    '[IndexNow]',
    '[ENV VALIDATION ERROR]',
    '[ENV VALIDATION FAILED]'
  ];

  const shouldSuppress = (chunk) => {
    const str = typeof chunk === 'string' ? chunk : chunk?.toString() || '';
    return suppressedLogPatterns.some((pattern) => str.includes(pattern));
  };

  process.stdout.write = function (chunk, encoding, callback) {
    if (shouldSuppress(chunk)) {
      if (typeof encoding === 'function') encoding();
      else if (typeof callback === 'function') callback();
      return true;
    }
    return originalStdoutWrite(chunk, encoding, callback);
  };

  process.stderr.write = function (chunk, encoding, callback) {
    if (shouldSuppress(chunk)) {
      if (typeof encoding === 'function') encoding();
      else if (typeof callback === 'function') callback();
      return true;
    }
    return originalStderrWrite(chunk, encoding, callback);
  };
}
