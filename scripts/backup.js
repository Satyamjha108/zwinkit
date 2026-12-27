const fs = require('fs');
const path = require('path');

const MAX_BACKUPS = 10;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

function runBackup() {
  if (!fs.existsSync(STORE_PATH)) {
    console.error(`Store file not found at ${STORE_PATH}`);
    process.exit(1);
  }

  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupName = `store-${timestamp}.json`;
  const backupPath = path.join(BACKUPS_DIR, backupName);

  fs.copyFileSync(STORE_PATH, backupPath);

  const backups = fs
    .readdirSync(BACKUPS_DIR)
    .filter((file) => /^store-.*\.json$/.test(file))
    .sort();

  const toDelete = backups.slice(0, Math.max(0, backups.length - MAX_BACKUPS));
  for (const file of toDelete) {
    fs.unlinkSync(path.join(BACKUPS_DIR, file));
  }

  console.log(JSON.stringify({
    ok: true,
    backup: backupPath,
    retained: Math.min(backups.length, MAX_BACKUPS),
    pruned: toDelete.length
  }));
}

runBackup();
