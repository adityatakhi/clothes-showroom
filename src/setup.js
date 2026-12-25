import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const path = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(path)) { console.log('An .env file already exists. It was left unchanged.'); }
else {
  const password = randomBytes(24).toString('base64url');
  writeFileSync(path, `ADMIN_PASSWORD=${password}\nPORT=3000\n`, {flag:'wx',mode:0o600});
  console.log(`Created local .env. Owner password: ${password}\nKeep this file private. Run npm start.`);
}
