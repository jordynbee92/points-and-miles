// Checks data/offers.json before it is published: node tools/check-offers.mjs [the previous offers.json]
// Problems stop the update. Notices are changes to look at twice, because a misread page looks just like a big change.
import {readFileSync} from 'node:fs';
const load = f => JSON.parse(readFileSync(f, 'utf8'));
const data = load(new URL('../data/offers.json', import.meta.url)), old = process.argv[2] && load(process.argv[2]);
const bad = [], look = [], ids = new Set(), today = new Date().toLocaleDateString('en-CA', {timeZone: 'America/Chicago'});
const date = d => /^\d{4}-\d\d-\d\d$/.test(d || ''), count = n => Number.isInteger(n) && n >= 0;
const known = new Set('id name issuer group biz n unit unitName upTo usual spend months fee firstFee how extra note ends soon link src seen was changed match noMatch issuerMatch art'.split(' '));
if (!date(data.updated) || data.updated > today) bad.push('updated is not a date up to today');
for (const o of data.offers) {
  const p = t => bad.push(`${o.id}: ${t}`);
  if (!/^[a-z0-9-]+$/.test(o.id || '') || ids.has(o.id)) p('missing, odd or repeated id');
  ids.add(o.id);
  for (const k of Object.keys(o)) if (!known.has(k)) p('unknown field ' + k);
  for (const k of ['name', 'issuer', 'unit', 'match']) if (!o[k]) p('no ' + k);
  if (!['bank', 'air', 'hotel', 'cash'].includes(o.group)) p('unknown group');
  if (!(o.n > 0) || ![o.spend, o.months, o.fee].every(count)) p('amount, spend, months or fee is not a whole number');
  if (!o.spend && !o.how) p('no spending and no explanation');
  if (!/^https:\/\/[^\s"]+$/.test(o.link || '') || /referyour|refer\./.test(o.link)) p('link must be the bank\'s own https page');
  if (!['bank', 'guide'].includes(o.src) || !date(o.seen) || o.seen > today) p('needs a source and the day it was read');
  if (o.ends && !date(o.ends)) p('end date is not a date');
  if (o.ends && o.ends < today) look.push(`${o.id}: ended ${o.ends}, so the app hides it`);
  for (const k of ['match', 'noMatch']) try { new RegExp(o[k] || ''); } catch { p(k + ' is not a valid pattern'); }
  if ((Date.now() - Date.parse(o.seen)) / 864e5 > 10) look.push(`${o.id}: not confirmed since ${o.seen}`);
}
if (old) {
  for (const o of old.offers) {
    const n = data.offers.find(x => x.id === o.id);
    if (!n) look.push(`${o.id}: removed`);
    else for (const k of ['n', 'spend', 'months', 'fee']) if (n[k] !== o[k]) look.push(`${o.id}: ${k} ${o[k]} is now ${n[k]}`);
  }
  if (data.offers.length < old.offers.length * 0.8) bad.push('more than a fifth of the offers disappeared');
}
look.forEach(t => console.log('Look:', t));
bad.forEach(t => console.log('Problem:', t));
console.log(`${data.offers.length} offers, ${bad.length} problems`);
process.exit(bad.length ? 1 : 0);
