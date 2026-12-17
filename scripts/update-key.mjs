// Prints the public half of the release key as a JWK (one line), baked into the app as VITE_UPDATE_KEY.
// The app accepts only in-app updates signed with the matching private key.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createPublicKey } from 'node:crypto';

const jwk = createPublicKey(readFileSync(join(process.env.UPDATE_KEY_DIR, 'pub.pem'))).export({ format: 'jwk' });
process.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(jwk).filter(([k]) => ['kty', 'n', 'e', 'crv', 'x', 'y'].includes(k)))));
