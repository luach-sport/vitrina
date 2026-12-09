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
    await setDoc(doc(c.firestore(), 'screens', SID), { playerUid: 'pc', owners: [], settings: { lang: 'he' }, created: 1, status: {}, ...data });
  });
}

test('a shop computer can register itself, but not pretend to be another player or add owners', async () => {
  await assertSucceeds(setDoc(doc(as('pc'), 'screens', 'new1'), { playerUid: 'pc', owners: [], settings: {}, created: 1, status: {} }));
  await assertFails(setDoc(doc(as('pc'), 'screens', 'new2'), { playerUid: 'other', owners: [], settings: {}, created: 1, status: {} }));
  await assertFails(setDoc(doc(as('pc'), 'screens', 'new3'), { playerUid: 'pc', owners: ['pc'], settings: {}, created: 1, status: {} }));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'screens', 'new4'), { playerUid: 'x', owners: [], settings: {}, created: 1, status: {} }));
});

test('a phone with the right code becomes an owner; wrong or expired code fails', async () => {
  await seed({ pairCode: '123456', pairExp: future() });
  await assertFails(updateDoc(doc(as('phone'), 'screens', SID), { owners: arrayUnion('phone'), claim: '000000' }));
  await assertSucceeds(updateDoc(doc(as('phone'), 'screens', SID), { owners: arrayUnion('phone'), claim: '123456' }));
  await seed({ pairCode: '222222', pairExp: Date.now() - 1000 });
  await assertFails(updateDoc(doc(as('late'), 'screens', SID), { owners: arrayUnion('late'), claim: '222222' }));
});

test('claiming cannot add someone else or change settings at the same time', async () => {
  await seed({ pairCode: '123456', pairExp: future() });
  await assertFails(updateDoc(doc(as('phone'), 'screens', SID), { owners: arrayUnion('friend'), claim: '123456' }));
  await assertFails(updateDoc(doc(as('phone'), 'screens', SID), { owners: arrayUnion('phone'), claim: '123456', 'settings.name': 'mine' }));
});

test('strangers cannot read or change a screen, its items or its files', async () => {
  await seed({ owners: ['owner'] });
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'screens', SID, 'items', 'i1'), { name: 'x' });
    await setDoc(doc(c.firestore(), 'screens', SID, 'chunks', 'i1_0'), { d: 'x' });
  });
  const s = as('stranger');
  await assertFails(getDoc(doc(s, 'screens', SID)));
  await assertFails(updateDoc(doc(s, 'screens', SID), { 'settings.name': 'hacked' }));
  await assertFails(getDoc(doc(s, 'screens', SID, 'items', 'i1')));
  await assertFails(getDocs(collection(s, 'screens', SID, 'items')));
  await assertFails(setDoc(doc(s, 'screens', SID, 'items', 'i2'), { name: 'spam' }));
  await assertFails(getDoc(doc(s, 'screens', SID, 'chunks', 'i1_0')));
  await assertFails(deleteDoc(doc(s, 'screens', SID)));
});

test('owner and player can work with items; only owners change settings or delete the screen', async () => {
  await seed({ owners: ['owner'] });
  await assertSucceeds(setDoc(doc(as('owner'), 'screens', SID, 'items', 'a'), { name: 'a' }));
  await assertSucceeds(setDoc(doc(as('pc'), 'screens', SID, 'items', 'b'), { name: 'b' }));
  await assertSucceeds(updateDoc(doc(as('owner'), 'screens', SID), { 'settings.name': 'Window', cmd: { t: 'next', at: 1 } }));
  await assertFails(updateDoc(doc(as('owner'), 'screens', SID), { playerUid: 'owner' }));
  await assertSucceeds(updateDoc(doc(as('pc'), 'screens', SID), { status: { seen: 1 } }));
  await assertSucceeds(updateDoc(doc(as('pc'), 'screens', SID), { 'settings.lang': 'en' }));
  await assertFails(updateDoc(doc(as('pc'), 'screens', SID), { 'settings.name': 'pc-name' }));
  await assertFails(updateDoc(doc(as('pc'), 'screens', SID), { owners: ['pc'] }));
  await assertFails(deleteDoc(doc(as('pc'), 'screens', SID)));
  await assertSucceeds(deleteDoc(doc(as('owner'), 'screens', SID)));
});

test('pairing codes: anyone signed in can look one up; only the screen itself writes it', async () => {
  await seed({});
  await assertSucceeds(setDoc(doc(as('pc'), 'codes', '123456'), { sid: SID, exp: future() }));
  await assertFails(setDoc(doc(as('evil'), 'codes', '654321'), { sid: SID, exp: future() }));
  await assertFails(setDoc(doc(as('evil'), 'codes', '123456'), { sid: 'evil-screen', exp: future() }));
  await assertSucceeds(getDoc(doc(as('phone'), 'codes', '123456')));
  await assertFails(getDocs(collection(as('phone'), 'codes')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'codes', '123456')));
  await assertSucceeds(deleteDoc(doc(as('pc'), 'codes', '123456')));
});
