import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../config/logger.js';
import { User } from '../models/User.model.js';
import { APPROVAL_STATUS, ROLES } from '../utils/constants.js';

async function seedAdmin() {
  const name = (process.env.SEED_ADMIN_NAME || 'Super Admin').trim();
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@cricketbuzz.local').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    logger.error('SEED_ADMIN_PASSWORD must be set (min 8 chars) before running seed:admin.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    logger.info({ email, role: existing.role }, 'Super Admin user already exists — skipping.');
    await disconnectDB();
    return;
  }

  await User.create({
    name,
    email,
    password,
    role: ROLES.SUPER_ADMIN,
    approvalStatus: APPROVAL_STATUS.APPROVED,
    organization: 'CricketBuzz Platform',
    isActive: true,
  });

  logger.info({ email }, 'Super Admin user created successfully.');
  await disconnectDB();
}

seedAdmin().catch(async (err) => {
  logger.error({ err: err.message }, 'Failed to seed Super Admin');
  await disconnectDB().catch(() => {});
  process.exit(1);
});
