// The private store on Firestore. Everything sits under owner/{the signed-in person's id}, and firestore.rules lets only that person in.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator}
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, terminate, clearIndexedDbPersistence, connectFirestoreEmulator}
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

export function cloud({emulator, ...config}) {
  const app = initializeApp(config), auth = initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence]});
  const db = initializeFirestore(app, {ignoreUndefinedProperties: true, localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})});
  if (emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  // Without a connection a write waits on this device and is sent later, so stop waiting for the answer after a moment.
  const write = p => Promise.race([p, new Promise(done => setTimeout(done, navigator.onLine ? 8000 : 0))]);
  return {
    watch: f => onAuthStateChanged(auth, user => f(!!user)),
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    // Signing out also removes the copy of the data kept on this device.
    async signOut() {
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {});
    },
    open() {
      const mine = path => ['owner', auth.currentUser.uid, ...path.split('/')];
      return {
        collection: c => ({onSnapshot: (f, fail) => onSnapshot(collection(db, ...mine(c)), f, fail)}),
        doc(path) {
          const d = doc(db, ...mine(path));
          return {set: x => write(setDoc(d, x)), update: x => write(updateDoc(d, x)), delete: () => write(deleteDoc(d))};
        }
      };
    }
  };
}
