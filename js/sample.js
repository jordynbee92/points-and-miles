// Made-up data for trying the app. Dates are worked out from today so it always looks current. Nothing here is real.
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };

export function sampleData() {
  const programs = {}, history = {};
  const add = (id, group, order, name, readings, more = {}) => {
    readings.forEach(([ago, b]) => { history[id + '_' + day(-ago)] = {p: id, d: day(-ago), b, s: 'check'}; });
    const [ago, balance] = readings.at(-1);
    programs[id] = {name, group, order, balance, checked: day(-ago), source: 'check', expires: null, expiryText: "Doesn't expire", failed: null, ...more};
  };
  add('bank-a', 'bank', 1, 'Example Bank Points', [[120, 18000], [60, 26500], [1, 31200]]);
  add('bank-b', 'bank', 2, 'Sample Card Rewards', [[90, 9000], [1, 4200]]);
  add('bank-c', 'bank', 1.5, 'Example Bank Points With a Long Name', [[60, 8200], [1, 9100]], {owner: 'Sam'});
  programs['bank-d'] = {name: 'Sample Card Rewards', group: 'bank', order: 2.5, balance: null, owner: 'Sam', expires: null, failed: null};
  add('air-a', 'air', 3, 'Example Air Miles', [[120, 40000], [45, 52000], [1, 47500]], {unit: 'miles', tier: 'Silver'});
  add('air-b', 'air', 4, 'Sample Airways', [[30, 1200]], {unit: 'miles', failed: 'The last check could not sign in'});
  add('hotel-a', 'hotel', 5, 'Example Hotels', [[90, 12000], [1, 15500]], {expires: day(70), tier: 'Gold'});
  return {
    programs, history,
    items: {
      'credit-a': {title: '$50 hotel credit', card: 'Example Travel Card', expires: day(6), tags: ['Hotels'], url: 'https://example.com/', note: 'Resets every quarter', done: false},
      'credit-b': {title: 'Free night certificate', card: 'Example Hotels Card', expires: day(48), tags: ['Hotels'], url: 'https://example.com/', note: 'Up to 35,000 points', done: false},
      'credit-c': {title: '$100 airline credit', card: 'Example Travel Card', expires: day(200), tags: ['Flights'], url: 'https://example.com/', note: '', done: false},
      'credit-d': {title: '$10 monthly rewards', card: 'Sample Cash Card', expires: day(12), tags: ['Rides', 'Dining', 'Shopping', 'Other'], note: '', done: false}
    },
    cards: {
      'card-a': {name: 'Example Travel Card', issuer: 'Example Bank', fee: 95, feeDue: day(40), opened: '2024-03-01', earns: 'Example points', perks: ['$50 hotel credit each quarter', 'No foreign transaction fees'], confirmed: true, art: ['#132a45', '#29486e']},
      'card-b': {name: 'Example Hotels Card', issuer: 'Sample Bank', fee: 150, feeDue: day(190), opened: '2025-06-10', earns: 'Hotel points', perks: ['Free night every year'], confirmed: true, art: ['#8a2b12', '#c4562f']},
      'card-c': {name: 'Sample Cash Card', issuer: 'Sample Bank', fee: 0, opened: '2023-01-15', earns: 'Cash back', perks: ['2% on everything'], confirmed: true, art: ['#0b6fb3', '#2b8fd0']}
    },
    trips: {
      'trip-a': {title: 'Lisbon', reason: 'Sample trip', start: day(24), end: day(29), travelers: 'Two travelers', legs: [
        {type: 'flight', date: day(24), time: '6:10 PM', endTime: '7:05 AM', from: 'BOS', to: 'LIS', title: 'Boston to Lisbon', carrier: 'Example Air 100', codes: [{label: 'Example Air', code: 'SAMPLE'}], details: ['Seats 12A and 12B']},
        {type: 'hotel', date: day(25), endDate: day(29), time: '3:00 PM', title: 'Example Hotel', carrier: '1 Sample Street, Lisbon', codes: [], missing: 'No confirmation number yet.', details: ['4 nights']},
        {type: 'flight', date: day(29), time: '11:30 AM', endTime: '2:20 PM', from: 'LIS', to: 'BOS', title: 'Lisbon to Boston', carrier: 'Example Air 101', codes: [{label: 'Example Air', code: 'SAMPLE'}], details: []}
      ]}
    }
  };
}
