// Where the app keeps its data. With no Firebase project in config.js it uses made-up sample data.
// watch(f) calls f(true) when someone is signed in and f(false) when nobody is.
// open() gives a store with collection(name).onSnapshot(show, fail) and doc('name/id').set / update / delete.
import {firebase} from './config.js';

export const sample = !firebase;

export async function connect() {
  if (firebase) return (await import('./cloud.js')).cloud(firebase);
  const {sampleData} = await import('./sample.js');
  return {watch: f => f(true), signIn: async () => {}, signOut: async () => {}, open: () => memory(sampleData())};
}

function memory(data) {
  const watchers = {};
  const show = c => ({docs: Object.entries(data[c]).map(([id, d]) => ({id, data: () => ({...d})}))});
  const changed = c => watchers[c]?.(show(c));
  return {
    collection: c => ({onSnapshot(f) { watchers[c] = f; f(show(c)); return () => { delete watchers[c]; }; }}),
    doc(path) {
      const [c, id] = path.split('/');
      return {
        set: async d => { data[c][id] = {...d}; changed(c); },
        update: async d => { data[c][id] = {...data[c][id], ...d}; changed(c); },
        delete: async () => { delete data[c][id]; changed(c); }
      };
    }
  };
}
