// Security rules tests, run against the Firestore emulator (npm run test:rules).
// Includes "break-in" attempts: a stranger reading or changing someone else's screen.
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, arrayUnion, collection, getDocs } from 'firebase/firestore';

let env;
const SID = 'shop1';
const future = () => Date.now() + 10 * 60e3;

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-vitrina', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const as = (uid) => env.authenticatedContext(uid).firestore();
async function seed(data) {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'vitrina_screens', SID), { playerUid: 'pc', owners: [], settings: { lang: 'he' }, created: 1, status: {}, ...data });
  });
}

test('a shop computer can register itself, but not pretend to be another player or add owners', async () => {
  await assertSucceeds(setDoc(doc(as('pc'), 'vitrina_screens', 'new1'), { playerUid: 'pc', owners: [], settings: {}, created: 1, status: {} }));
  await assertFails(setDoc(doc(as('pc'), 'vitrina_screens', 'new2'), { playerUid: 'other', owners: [], settings: {}, created: 1, status: {} }));
  await assertFails(setDoc(doc(as('pc'), 'vitrina_screens', 'new3'), { playerUid: 'pc', owners: ['pc'], settings: {}, created: 1, status: {} }));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'vitrina_screens', 'new4'), { playerUid: 'x', owners: [], settings: {}, created: 1, status: {} }));
});

test('a phone with the right code becomes an owner; wrong or expired code fails', async () => {
  await seed({ pairCode: '123456', pairExp: future() });
  await assertFails(updateDoc(doc(as('phone'), 'vitrina_screens', SID), { owners: arrayUnion('phone'), claim: '000000' }));
  await assertSucceeds(updateDoc(doc(as('phone'), 'vitrina_screens', SID), { owners: arrayUnion('phone'), claim: '123456' }));
  await seed({ pairCode: '222222', pairExp: Date.now() - 1000 });
  await assertFails(updateDoc(doc(as('late'), 'vitrina_screens', SID), { owners: arrayUnion('late'), claim: '222222' }));
});

test('claiming cannot add someone else or change settings at the same time', async () => {
  await seed({ pairCode: '123456', pairExp: future() });
  await assertFails(updateDoc(doc(as('phone'), 'vitrina_screens', SID), { owners: arrayUnion('friend'), claim: '123456' }));
  await assertFails(updateDoc(doc(as('phone'), 'vitrina_screens', SID), { owners: arrayUnion('phone'), claim: '123456', 'settings.name': 'mine' }));
});

test('strangers cannot read or change a screen, its items or its files', async () => {
  await seed({ owners: ['owner'] });
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'vitrina_screens', SID, 'items', 'i1'), { name: 'x' });
    await setDoc(doc(c.firestore(), 'vitrina_screens', SID, 'chunks', 'i1_0'), { d: 'x' });
  });
  const s = as('stranger');
  await assertFails(getDoc(doc(s, 'vitrina_screens', SID)));
  await assertFails(updateDoc(doc(s, 'vitrina_screens', SID), { 'settings.name': 'hacked' }));
  await assertFails(getDoc(doc(s, 'vitrina_screens', SID, 'items', 'i1')));
  await assertFails(getDocs(collection(s, 'vitrina_screens', SID, 'items')));
  await assertFails(setDoc(doc(s, 'vitrina_screens', SID, 'items', 'i2'), { name: 'spam' }));
  await assertFails(getDoc(doc(s, 'vitrina_screens', SID, 'chunks', 'i1_0')));
  await assertFails(deleteDoc(doc(s, 'vitrina_screens', SID)));
});

test('owner and player can work with items; only owners change settings or delete the screen', async () => {
  await seed({ owners: ['owner'] });
  await assertSucceeds(setDoc(doc(as('owner'), 'vitrina_screens', SID, 'items', 'a'), { name: 'a' }));
  await assertSucceeds(setDoc(doc(as('pc'), 'vitrina_screens', SID, 'items', 'b'), { name: 'b' }));
  await assertSucceeds(updateDoc(doc(as('owner'), 'vitrina_screens', SID), { 'settings.name': 'Window', cmd: { t: 'next', at: 1 } }));
  await assertFails(updateDoc(doc(as('owner'), 'vitrina_screens', SID), { playerUid: 'owner' }));
  await assertSucceeds(updateDoc(doc(as('pc'), 'vitrina_screens', SID), { status: { seen: 1 } }));
  await assertSucceeds(updateDoc(doc(as('pc'), 'vitrina_screens', SID), { 'settings.lang': 'en' }));
  await assertFails(updateDoc(doc(as('pc'), 'vitrina_screens', SID), { 'settings.name': 'pc-name' }));
  await assertFails(updateDoc(doc(as('pc'), 'vitrina_screens', SID), { owners: ['pc'] }));
  await assertFails(deleteDoc(doc(as('pc'), 'vitrina_screens', SID)));
  await assertSucceeds(deleteDoc(doc(as('owner'), 'vitrina_screens', SID)));
});

test('pairing codes: anyone signed in can look one up; only the screen itself writes it', async () => {
  await seed({});
  await assertSucceeds(setDoc(doc(as('pc'), 'vitrina_codes', '123456'), { sid: SID, exp: future() }));
  await assertFails(setDoc(doc(as('evil'), 'vitrina_codes', '654321'), { sid: SID, exp: future() }));
  await assertFails(setDoc(doc(as('evil'), 'vitrina_codes', '123456'), { sid: 'evil-screen', exp: future() }));
  await assertSucceeds(getDoc(doc(as('phone'), 'vitrina_codes', '123456')));
  await assertFails(getDocs(collection(as('phone'), 'vitrina_codes')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'vitrina_codes', '123456')));
  await assertSucceeds(deleteDoc(doc(as('pc'), 'vitrina_codes', '123456')));
});
