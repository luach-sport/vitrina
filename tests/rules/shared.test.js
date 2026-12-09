// The project is shared with חיברתי: its part of the rules must keep working exactly as before,
// and neither app can see the other's data.
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, getDocs, collection, deleteDoc } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-shared', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });
const as = (uid) => env.authenticatedContext(uid).firestore();

test('חיברתי: a phone code, allow-list and mailbox work as before', async () => {
  await assertSucceeds(setDoc(doc(as('a'), 'chibarti_codes', '12345678'), { uid: 'a', name: 'A', pub: 'k', ts: 1 }));
  await assertFails(setDoc(doc(as('b'), 'chibarti_codes', '1234'), { uid: 'b', name: 'B', pub: 'k', ts: 1 }));
  await assertSucceeds(getDoc(doc(as('b'), 'chibarti_codes', '12345678')));
  await assertFails(getDocs(collection(as('b'), 'chibarti_codes')));
  await assertSucceeds(setDoc(doc(as('b'), 'chibarti_inbox', 'a', 'm', 'r1'), { from: 'b', t: 'req', ts: 1 }));
  await assertFails(setDoc(doc(as('b'), 'chibarti_inbox', 'a', 'm', 'x1'), { from: 'b', t: 'msg', ts: 1 }));
  await assertSucceeds(setDoc(doc(as('a'), 'chibarti_allow', 'a', 'from', 'b'), { ts: 1 }));
  await assertSucceeds(setDoc(doc(as('b'), 'chibarti_inbox', 'a', 'm', 'x2'), { from: 'b', t: 'msg', ts: 1 }));
  await assertSucceeds(getDoc(doc(as('a'), 'chibarti_inbox', 'a', 'm', 'x2')));
  await assertFails(getDoc(doc(as('b'), 'chibarti_inbox', 'a', 'm', 'x2')));
  await assertSucceeds(deleteDoc(doc(as('a'), 'chibarti_inbox', 'a', 'm', 'x2')));
});

test('the two apps cannot see each other, and the rest of the project stays closed', async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'vitrina_screens', 's1'), { playerUid: 'pc', owners: ['owner'], settings: {}, created: 1, status: {} });
    await setDoc(doc(c.firestore(), 'chibarti_inbox', 'a', 'm', 'x'), { from: 'b', t: 'msg', ts: 1 });
    await setDoc(doc(c.firestore(), 'messages', 'old'), { text: 'old chat test' });
  });
  await assertFails(getDoc(doc(as('a'), 'vitrina_screens', 's1')));
  await assertFails(getDoc(doc(as('owner'), 'chibarti_inbox', 'a', 'm', 'x')));
  await assertFails(getDoc(doc(as('owner'), 'messages', 'old')));
  await assertFails(setDoc(doc(as('owner'), 'messages', 'new'), { text: 'x' }));
  await assertFails(setDoc(doc(as('owner'), 'screens', 'x'), { playerUid: 'owner', owners: [] }));
});
