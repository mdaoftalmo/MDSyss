#!/usr/bin/env node
/**
 * preboot.js — Runs migrations + seed ONCE before the NestJS server starts.
 * Called by: node preboot.js && node dist/main
 * 
 * Env vars:
 *   RUN_MIGRATIONS=true  → prisma db push (no migration files) or migrate deploy
 *   RUN_SEED=true        → prisma db seed (idempotent)
 */
const { execSync } = require('child_process');

function run(cmd, label) {
  console.log(`\n⏳ ${label}...`);
  try {
    execSync(cmd, { stdio: 'inherit', cwd: __dirname });
    console.log(`✅ ${label} — OK`);
    return true;
  } catch (err) {
    console.error(`⚠️  ${label} — FALHOU (continuando)`);
    return false;
  }
}

async function main() {
  console.log('═══════════════════════════════════════════════════');
  console.log(' ERP MDV Oftalmologia — Preboot');
  console.log('═══════════════════════════════════════════════════');
  console.log(` NODE_ENV        = ${process.env.NODE_ENV || 'development'}`);
  console.log(` PORT            = ${process.env.PORT || '(not set)'}`);
  console.log(` RUN_MIGRATIONS  = ${process.env.RUN_MIGRATIONS || 'false'}`);
  console.log(` RUN_SEED        = ${process.env.RUN_SEED || 'false'}`);
  console.log(` DATABASE_URL    = ${process.env.DATABASE_URL ? '✓ set' : '✗ MISSING'}`);
  console.log('═══════════════════════════════════════════════════');

  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not set — skipping preboot');
    return;
  }

  // Always generate Prisma client (ensures it matches the schema)
  run('npx prisma generate', 'Prisma Generate');

  // Migrations / schema push
  if (process.env.RUN_MIGRATIONS === 'true') {
    // Check if migrations directory exists with actual migrations
    const fs = require('fs');
    const hasFolder = fs.existsSync('./prisma/migrations');
    let migrationCount = 0;
    if (hasFolder) {
      migrationCount = fs.readdirSync('./prisma/migrations')
        .filter(f => fs.statSync(`./prisma/migrations/${f}`).isDirectory()).length;
    }

    if (migrationCount > 0) {
      run('npx prisma migrate deploy', `Prisma Migrate Deploy (${migrationCount} migrations)`);
    } else {
      run('npx prisma db push --accept-data-loss', 'Prisma DB Push (no migrations — first deploy)');
    }
  } else {
    console.log('\n⏭️  Migrations SKIPPED (RUN_MIGRATIONS != true)');
  }

  // Seed
  if (process.env.RUN_SEED === 'true') {
    run('npx prisma db seed', 'Prisma Seed');
  } else {
    console.log('⏭️  Seed SKIPPED (RUN_SEED != true)');
  }

  console.log('\n═══════════════════════════════════════════════════');
  console.log(' ✅ Preboot complete — starting server');
  console.log('═══════════════════════════════════════════════════\n');
}

main().catch(err => {
  console.error('❌ Preboot error:', err.message);
  // Don't exit 1 — let the server try to start anyway
});
