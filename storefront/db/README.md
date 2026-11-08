# Local database operations

## Start the store
Run commands in storefront. Use npm.cmd on Windows. After installing dependencies, run `npm run dev`. To serve the production build on the review URL, use `npm run build` followed by `npm run start -- -p 3059`. Both start commands check PostgreSQL and apply pending migrations first. After a Windows restart, start the app the same way.

The local Windows installation uses native PostgreSQL 18.6 from the EDB Windows binaries archive. The bin, lib and share folders are installed under %LOCALAPPDATA%/Bhavnaz/pgsql. On another machine, install those folders from the official archive or provide a standard PostgreSQL connection. Run first-time setup once before launching concurrent instances.

Data lives under %LOCALAPPDATA%/Bhavnaz/cluster18, outside the checkout and OneDrive. The server listens on 127.0.0.1:55438, with SCRAM password authentication. The private connection.json in the same user profile contains local credentials. Keep it private. Never copy the live cluster using a file-sync tool. Closing the app leaves PostgreSQL available. Its default WAL and disk flush settings apply to committed data.

## Migrate
Use `npm run db:setup`. Add sequential, immutable SQL files under db/migrations using the naming convention 002_feature.sql. Migrations use a session advisory lock, checksums and a single transaction. Existing populated databases receive a backup before pending changes. A failed migration rolls back; resolve the cause and retry. A checksum mismatch requires investigation. The original catalogue migration adopts the earlier garments table. Sample records are inserted only on first initialization of the managed local catalogue.

For standard PostgreSQL set DATABASE_URL in .env.local or the process environment. Use a database owned by the migration role. Install matching PostgreSQL client tools, set PG_BIN to their directory and BHAVNAZ_BACKUP_DIR to a writable backup directory. The explicit URL takes precedence over local setup. Use a restricted application role and separate migration credentials when deploying. The local development role can create isolated restore databases.

## Back up and recover
Run `npm run db:backup` for a consistent full application-database dump. The local setup also backs up on the first app startup of each UTC day, and before schema changes to a populated database. Dumps use PostgreSQL custom format and become visible after pg_dump and archive listing succeed. Default location: %LOCALAPPDATA%/Bhavnaz/backups. There is no background backup scheduler. Backups on the same drive protect against logical damage; for disk loss, copy completed dumps to separate storage. Back up separately stored media when uploads are introduced.

Run `npm run db:restore -- "C:/path/to/backup.dump"` with a trusted dump. It creates a new database and prints its name. Existing application records stay online. The maintenance role needs CREATEDB. Validate the restored catalogue, counts and transactions, then point DATABASE_URL at the recovered database and restart the app to switch over. If storage is lost, reinstall PostgreSQL, initialize an empty development instance and restore the saved dump.

Run `node scripts/verify-recovery.mjs --restart-local` during a local maintenance window to repeat the recovery drill. It writes a unique marker, backs it up, restarts the local cluster, verifies the marker in both the original and a separate restored database, checks migration idempotence and detects altered migration history. Drill archives are isolated under recovery-drills.

## Diagnose
Check %LOCALAPPDATA%/Bhavnaz/postgres.log, free disk space and availability of port 55438. If configuration or the cluster goes missing, investigate before creating anything. Query errors surface through the application's retry screen. Startup and migration errors stop startup. Never use the old in-memory catalogue as a fallback.

## Owner dashboard
Open http://127.0.0.1:3059/admin and use the private password stored in %LOCALAPPDATA%/Bhavnaz/owner-login.txt. For a new dedicated local installation, run node scripts/owner-setup.mjs once after database setup. Running it again preserves the existing credential. The administrator uses a separate session from customer accounts; there is no public owner registration.

Start with Categories and Collections, then create products and set each size/colour stock in Inventory. A draft may be saved before its photo is available. Publishing requires a primary image. Upload JPEG, PNG or WebP images up to 4 MB each and optional MP4 video up to 16 MB; keep each save under 25 MB. Catalogue media live in a separate PostgreSQL table and are covered by the database dump. A category must have its products reassigned before deletion.

Homepage Management controls the active banner and section order. Enabling another banner or promotion switches the enabled entry. Offer dates are inclusive calendar dates in India. Promotions control displayed terms; monetary application belongs to checkout. Settings allows an empty social field to remove a link and blank website copy to restore the original text. The Orders destination is reserved for the ordering milestone.

After changing management features, run npm.cmd run build and node scripts/verify-admin.mjs to verify owner and customer boundaries and public changes in an isolated development database.
