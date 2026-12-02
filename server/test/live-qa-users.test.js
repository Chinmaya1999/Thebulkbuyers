const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { configuredAccounts, seedLiveQaUsers } = require('../seed/live-qa-users');

const env = overrides => ({
  NODE_ENV: 'production',
  SEED_LIVE_QA_USERS: 'true',
  ADMIN_EMAIL: 'admin@thebulkbuyers.com',
  LIVE_QA_BUYER_EMAIL: 'qa-buyer@example.test',
  LIVE_QA_BUYER_PASSWORD: 'Buyer-QA-LongPassword-2026!',
  LIVE_QA_SELLER_EMAIL: 'qa-seller@example.test',
  LIVE_QA_SELLER_PASSWORD: 'Seller-QA-LongPassword-2026!',
  LIVE_QA_AGENT_EMAIL: 'qa-agent@example.test',
  LIVE_QA_AGENT_PASSWORD: 'Agent-QA-LongPassword-2026!',
  ...overrides
});

function fakeDb() {
  const users = new Map();
  return {
    users,
    async tx(callback) {
      return callback({
        async get(_sql, email) {
          return users.get(email) || null;
        },
        async run(_sql, _name, email, passwordHash, role) {
          if (users.has(email)) return { rows: [] };
          users.set(email, { id: users.size + 1, role, passwordHash });
          return { rows: [{ id: users.size }] };
        }
      });
    }
  };
}

test('live QA account creation is disabled unless explicitly enabled', async () => {
  assert.deepEqual(configuredAccounts({ NODE_ENV: 'production' }), []);
  const db = fakeDb();
  assert.deepEqual(await seedLiveQaUsers(db, { NODE_ENV: 'production' }), []);
  assert.equal(db.users.size, 0);
});

test('live QA account provisioning requires production and complete unique secrets', () => {
  assert.throws(() => configuredAccounts(env({ NODE_ENV: 'development' })), /only be enabled in production/);
  assert.throws(() => configuredAccounts(env({ LIVE_QA_AGENT_PASSWORD: '' })), /Missing live QA account settings/);
  assert.throws(() => configuredAccounts(env({ LIVE_QA_SELLER_EMAIL: 'qa-buyer@example.test' })), /different email/);
  assert.throws(() => configuredAccounts(env({ LIVE_QA_BUYER_EMAIL: 'admin@thebulkbuyers.com' })), /production admin email/);
  assert.throws(() => configuredAccounts(env({ LIVE_QA_BUYER_EMAIL: 'buyer@demo.com' })), /shared demo email/);
  assert.throws(() => configuredAccounts(env({ LIVE_QA_AGENT_PASSWORD: 'Demo@12345' })), /at least 20 characters/);
});

test('live QA provisioning creates only buyer, seller, and agent users and is idempotent', async () => {
  const db = fakeDb(), config = env();
  const first = await seedLiveQaUsers(db, config);
  assert.deepEqual(first.map(account => [account.role, account.created]), [
    ['buyer', true], ['seller', true], ['agent', true]
  ]);
  assert.equal(db.users.size, 3);
  assert.equal(bcrypt.compareSync(config.LIVE_QA_BUYER_PASSWORD, db.users.get(config.LIVE_QA_BUYER_EMAIL).passwordHash), true);

  const second = await seedLiveQaUsers(db, config);
  assert.deepEqual(second.map(account => account.created), [false, false, false]);
  assert.equal(db.users.size, 3);
});

test('live QA provisioning refuses to reuse an email assigned to another role', async () => {
  const db = fakeDb(), config = env();
  db.users.set(config.LIVE_QA_BUYER_EMAIL, { id: 1, role: 'seller' });
  await assert.rejects(seedLiveQaUsers(db, config), /different role/);
});
