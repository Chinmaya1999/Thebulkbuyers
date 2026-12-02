const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { isEmail } = require('../util');

const ACCOUNT_SPECS = [
  { role: 'buyer', name: 'Live QA Buyer', company: 'The Bulk Buyers QA', emailKey: 'LIVE_QA_BUYER_EMAIL', passwordKey: 'LIVE_QA_BUYER_PASSWORD' },
  { role: 'seller', name: 'Live QA Supplier', company: 'The Bulk Buyers QA', emailKey: 'LIVE_QA_SELLER_EMAIL', passwordKey: 'LIVE_QA_SELLER_PASSWORD' },
  { role: 'agent', name: 'Live QA Agent', company: 'The Bulk Buyers QA', emailKey: 'LIVE_QA_AGENT_EMAIL', passwordKey: 'LIVE_QA_AGENT_PASSWORD' }
];

function configuredAccounts(env) {
  if (env.SEED_LIVE_QA_USERS !== 'true') return [];
  if (env.NODE_ENV !== 'production') throw new Error('SEED_LIVE_QA_USERS can only be enabled in production');

  const missing = ACCOUNT_SPECS.flatMap(({ emailKey, passwordKey }) =>
    [emailKey, passwordKey].filter(key => !env[key]?.trim()));
  if (missing.length) throw new Error(`Missing live QA account settings: ${missing.join(', ')}`);

  const adminEmail = (env.ADMIN_EMAIL || 'admin@thebulkbuyers.com').trim().toLowerCase();
  const accounts = ACCOUNT_SPECS.map(spec => ({
    role: spec.role,
    name: spec.name,
    company: spec.company,
    email: env[spec.emailKey].trim().toLowerCase(),
    password: env[spec.passwordKey]
  }));
  const emails = accounts.map(account => account.email);
  if (emails.some(email => !isEmail(email))) throw new Error('Live QA account email settings must contain valid email addresses');
  if (new Set(emails).size !== emails.length) throw new Error('Each live QA role must have a different email address');
  if (emails.includes(adminEmail)) throw new Error('Live QA account emails must not use the production admin email');
  if (emails.some(email => email.endsWith('@demo.com'))) throw new Error('Live QA accounts must not use shared demo email addresses');

  const passwords = accounts.map(account => account.password);
  if (new Set(passwords).size !== passwords.length) throw new Error('Each live QA role must have a different password');
  if (passwords.some(password => password.length < 20 || /\s/.test(password)
    || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password))) {
    throw new Error('Live QA passwords must be unique, at least 20 characters, and include upper/lowercase letters, numbers, and symbols');
  }
  return accounts;
}

async function seedLiveQaUsers(db, env = process.env) {
  const accounts = configuredAccounts(env);
  const results = [];
  for (const account of accounts) {
    const created = await db.tx(async tx => {
      const existing = await tx.get('SELECT id,role FROM users WHERE lower(email)=?', account.email);
      if (existing) {
        if (existing.role !== account.role) throw new Error(`Live QA email ${account.email} is already assigned to a different role`);
        return false;
      }

      const referralCode = `TBBQA${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      const insert = await tx.run(`INSERT INTO users(name,email,password_hash,role,status,referral_code,company,country,admin_notes)
        VALUES(?,?,?,?,'active',?,?,'India','Deployment-provisioned QA account; do not use for real business activity')
        ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
      account.name, account.email, bcrypt.hashSync(account.password, 12), account.role, referralCode, account.company);
      if (insert.rows.length) return true;

      const raced = await tx.get('SELECT role FROM users WHERE lower(email)=?', account.email);
      if (!raced || raced.role !== account.role) throw new Error(`Could not safely provision live QA account ${account.email}`);
      return false;
    });
    results.push({ role: account.role, email: account.email, created });
  }
  return results;
}

module.exports = { configuredAccounts, seedLiveQaUsers };
