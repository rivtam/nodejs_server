const { Pool } = require('pg');
const db = require('../src/db');
const { atlas_db } = require('../src/config');
const { jest } = require('@jest/globals');

jest.mock('pg', () => {
  const mPool = {
    query: jest.fn(),
    connect: jest.fn(),
    on: jest.fn(),
    end: jest.fn(),
  };
  return { Pool: jest.fn(() => mPool) };
});

describe('Database Module', () => {
  let pool;

  beforeAll(() => {
    pool = new Pool();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should initialize connection pool with correct parameters', () => {
    expect(Pool).toHaveBeenCalledWith({
      user: atlas_db.user,
      password: atlas_db.password,
      host: process.env.DB_HOST || 'localhost',
      database: atlas_db.database,
      client_encoding: 'utf8',
      port: atlas_db.port,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 1000,
    });
  });

  test('should handle connection errors and attempt to reconnect', async () => {
    const error = new Error('Connection error');
    pool.on.mockImplementationOnce((event, callback) => {
      if (event === 'error') callback(error);
    });

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');

    await pool.on('error', error);

    expect(consoleErrorSpy).toHaveBeenCalledWith('Unexpected database connection error:', error);
    expect(consoleLogSpy).toHaveBeenCalledWith('Attempting to reconnect to the database...');
    expect(pool.end).toHaveBeenCalled();
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 5000);

    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
    setTimeoutSpy.mockRestore();
  });

  test('should export query function that calls pool.query', async () => {
    const text = 'SELECT * FROM users';
    const params = [];
    await db.query(text, params);
    expect(pool.query).toHaveBeenCalledWith(text, params);
  });

  test('should export get_client function that calls pool.connect', async () => {
    await db.get_client();
    expect(pool.connect).toHaveBeenCalled();
  });
});
