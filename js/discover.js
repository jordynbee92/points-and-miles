// The Discover tab: current card offers from data/offers.json, which is public and refreshed once a day.
// Which of these cards are already held is worked out here on the device, from the private store. It is never written to that file.
const GROUPS = [['bank', 'Bank points'], ['air', 'Airlines'], ['hotel', 'Hotels'], ['cash', 'Cash back']];
const pick = {group: 'all', biz: false};
let data = null, failed = false, at = 0;

/* Reads the file again when it is over an hour old. The last good copy stays if that doesn't work */
export async function loadOffers() {
  if (data && Date.now() - at < 36e5) return false;
  try {
    const r = await fetch('data/offers.json', {cache: 'no-cache'});
    if (!r.ok) throw Error(r.status);
    const d = await r.json();
    if (!Array.isArray(d.offers)) throw Error('No offers in the file');
    data = d; failed = false; at = Date.now();
  } catch { failed = true; }
  return true;
}

const rx = t => { try { return t ? new RegExp(t, 'i') : null; } catch { return null; } };
export function held(o, cards) {
  const yes = rx(o.match), no = rx(o.noMatch);
  return !!yes && cards.find(c => {
    if (c.closed) return false;
    const name = String(c.name ?? ''), all = name + ' ' + (c.issuer ?? '');
    return yes.test(name) && !no?.test(name) && /business|\bink\b|\bbiz\b/i.test(name) === !!o.biz
      && (!o.issuerMatch || /amex|american express/i.test(all));
  });
}

export function discover({E, num, fd, days, url, chip, cards, selected}) {
  if (!data) return {html: `<div class="empty">${failed ? "<b>The offers couldn't load</b>Check your connection and open this tab again." : 'Loading card offers…'}</div>`};
  const live = data.offers.filter(o => !o.ends || days(o.ends) >= 0);
  const amount = o => o.unit === '$' ? '$' + num(o.n) + (o.unitName ? ' ' + o.unitName : '') : num(o.n) + ' ' + o.unit;
  const bonus = o => (o.upTo ? 'Up to ' : '') + amount(o);
  const spend = o => o.spend ? `Spend $${num(o.spend)} in ${o.months} months` : 'No spending needed';
  const fee = o => o.fee ? `$${num(o.fee)} a year` : 'No annual fee';
  const ending = o => o.ends ? 'Ends ' + fd(o.ends) : o.soon ? 'Limited time, no end date given' : '';
  const close = o => !!o.ends && days(o.ends) <= 30;
  const fresh = o => o.changed && days(o.changed) >= -14;
  const change = o => !fresh(o) ? '' : o.was ? `Was ${o.unit === '$' ? '$' : ''}${num(o.was)} until ${fd(o.changed)}` : 'New ' + fd(o.changed);

  const shown = live.filter(o => !!o.biz === pick.biz && (pick.group === 'all' || o.group === pick.group)).sort((a, b) => b.n - a.n);
  const o = shown.find(x => x.id === selected) || shown[0];
  const row = x => `<button class="row cd2 of" data-sel="${E(x.id)}" aria-pressed="${x === o}">${chip(x)}<span class="a">${E(x.name)}</span><b class="bonus">${E(bonus(x))}</b><span class="u">${E(spend(x) + ', ' + (x.fee ? `$${num(x.fee)} fee` : 'no fee'))}</span>${close(x) || fresh(x) || held(x, cards) ? `<span class="u flag">${E([held(x, cards) && 'You have this card', close(x) && ending(x), change(x)].filter(Boolean).join('. '))}</span>` : ''}</button>`;
  const chips = [['all', 'All'], ...GROUPS].map(([k, t]) => `<button data-offers="${k}" aria-pressed="${pick.group === k}">${t}</button>`).join('');
  const who = [[false, 'Personal'], [true, 'Business']].map(([b, t]) => `<button data-offerbiz="${b ? 1 : ''}" aria-pressed="${pick.biz === b}">${t}</button>`).join('');
  const old = days(data.updated) < -2;
  const list = `<div class="list" id="list"><div class="filters"><div class="seg" role="group" aria-label="Personal or business cards">${who}</div><div class="picks" role="group" aria-label="Kind of rewards">${chips}</div></div>
    <p class="note${old ? ' warn' : ''}">${old ? `Last updated ${E(fd(data.updated))}. Some of these may have changed.` : `Updated ${E(fd(data.updated))}`}</p>
    ${GROUPS.map(([k, t]) => { const r = shown.filter(x => x.group === k); return r.length ? `<h3>${t}</h3>${r.map(row).join('')}` : ''; }).join('') || '<p class="note">No offers of this kind right now.</p>'}</div>`;
  if (!o) return {html: `<div class="split">${list}<div class="det" id="det"></div></div>`};

  const mine = held(o, cards), feeText = o.firstFee === 0 && o.fee ? `$0 the first year, then $${num(o.fee)}` : fee(o);
  const rows = [['To earn it', o.how || `Spend $${num(o.spend)} in the first ${o.months} months.`], ['Also', o.extra], ['Annual fee', feeText], ['Usual offer', o.usual && (o.unit === '$' ? '$' : '') + num(o.usual)], ['Ends', o.ends ? fd(o.ends) : o.soon ? 'Limited time. The bank gives no date.' : 'No date given'], ['Changed', change(o)], ['Good to know', o.note]].filter(x => x[1]);
  const guide = o.src === 'guide', site = guide ? url(data.guide?.url) : null, by = E(o.issuer);
  const source = guide
    ? `From ${site ? `<a href="${E(site)}" target="_blank" rel="noopener">${E(data.guide.name)}</a>` : 'a card guide'} as of ${E(fd(o.seen))}. ${by}'s own page did not show this offer, so check it there.`
    : `Read on the bank's or card program's own page, ${E(fd(o.seen))}.`;
  return {id: o.id, html: `<div class="split">${list}<div class="det" id="det">${chip(o, 1)}<h2 class="offer">${E(bonus(o))}</h2><p class="s">${by}${o.biz ? ', business card' : ''}</p>
    ${mine ? `<p class="have">You have this card (${E(mine.name)}). Most banks only give a welcome offer to new cardholders.</p>` : ''}${o.upTo && o.issuer === 'American Express' ? '<p class="have">Amex decides your amount when you apply, and it can be lower than this.</p>' : ''}
    ${url(o.link) ? `<div class="acts"><a class="btn p" href="${E(o.link)}" target="_blank" rel="noopener">See the card's page</a></div>` : ''}
    <dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${E(b)}</dd></div>`).join('')}</dl><p class="s src">${source}</p></div></div>`};
}

/* A tap on one of the filters. True when the list needs drawing again */
export function filterOffers(d) {
  if (d.offers) pick.group = d.offers; else if ('offerbiz' in d) pick.biz = !!d.offerbiz; else return false;
  return true;
}

export const searchOffers = q => (data?.offers || []).filter(o => [o.name, o.issuer, o.unit].some(x => String(x).toLowerCase().includes(q)));
/* Opening an offer from search or a link also turns to its side, personal or business */
export function reveal(id) {
  const o = data?.offers.find(x => x.id === id);
  if (o) { pick.biz = !!o.biz; if (pick.group !== 'all') pick.group = o.group; }
}
