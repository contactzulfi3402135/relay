/* Sample leads the demo runs on, plus the words the agent writes for each one.
   Three households, rotating — every Run picks the next one. */

const LEADS = [
  {
    name: 'Sarah Mitchell',
    firstName: 'Sarah',
    email: 'sarah.mitchell@gmail.com',
    phone: '(512) 555-0184',
    source: 'Website form · /contact',
    service: 'Kitchen remodel',
    budget: '$18,000–25,000',
    timeline: 'Start early January',
    contactPref: 'Phone call',
    slotDay: 'Thursday',
    slotTime: '10:30 AM',
    tentative: false,
    score: 86,
    intent: 'Quote request — ready to talk',
    message: "Hi — we're looking to redo our kitchen early next year and need a proper quote before we commit to anything. Budget is around $18–25k for cabinets, counters and fitting. Could someone call me Thursday morning to talk it through? Thanks, Sarah",
    chips: [
      ['Job', 'Kitchen remodel'],
      ['Budget', '$18,000–25,000'],
      ['Start', 'Early January'],
      ['Wants', 'Call Thursday AM']
    ]
  },
  {
    name: 'David Okafor',
    firstName: 'David',
    email: 'd.okafor@outlook.com',
    phone: '(512) 555-0117',
    source: 'Website form · /contact',
    service: 'Bathroom repair',
    budget: 'Not sure yet',
    timeline: 'As soon as possible',
    contactPref: 'Phone call',
    slotDay: 'Friday',
    slotTime: '9:00 AM',
    tentative: false,
    score: 92,
    intent: 'Repair — water getting in, urgent',
    message: "Hello, our shower has started leaking through the kitchen ceiling below. I've turned the water off to that bathroom but we only have the one other bathroom, so it's fairly urgent. Can someone come Friday morning to look at it? I don't know what this sort of repair costs — happy to be guided. David",
    chips: [
      ['Job', 'Bathroom repair'],
      ['Problem', 'Leak, ceiling below'],
      ['Budget', 'Not sure yet'],
      ['Wants', 'Visit Friday AM']
    ]
  },
  {
    name: 'Priya Nair',
    firstName: 'Priya',
    email: 'priya.nair@yahoo.com',
    phone: '(512) 555-0143',
    source: 'Website form · /contact',
    service: 'Deck and pergola',
    budget: '$8,000–12,000',
    timeline: 'Spring, no rush',
    contactPref: 'Email',
    slotDay: null,
    slotTime: null,
    tentative: true,
    tentativeDay: 'Tuesday',
    tentativeTime: '2:00 PM',
    score: 64,
    intent: 'Quote request — comparing quotes',
    message: "Hello, I'm getting quotes for a deck and pergola in our back garden, roughly 5 by 4 metres. Budget somewhere between $8–12k. We're not in a rush — spring is fine — and email suits me better than calls while I'm at work. Could you send over a rough price and what's included? Priya",
    chips: [
      ['Job', 'Deck and pergola'],
      ['Budget', '$8,000–12,000'],
      ['Start', 'Spring, no rush'],
      ['Wants', 'Email, not calls']
    ]
  }
];

function draftEmail(lead) {
  const subject = 'Re: ' + lead.service + ' — ' + (lead.slotDay ? 'call on ' + lead.slotDay : 'your enquiry');
  let middle;
  if (lead.slotDay && lead.service === 'Kitchen remodel') {
    middle = "Thanks for getting in touch about the kitchen. A budget of " + lead.budget + " is a sensible place to start for cabinets, counters and fitting, and early January suits us well — it's before our spring diary fills up.\n\nI've put a call in the diary for " + lead.slotDay + ' at ' + lead.slotTime + " on " + lead.phone + ". It'll take about twenty minutes: we'll talk through the layout, what you're keeping, and what you'd change, and I'll follow it with a written quote — no obligation either way.";
  } else if (lead.slotDay) {
    middle = "Sorry to hear about the leak — you did the right thing turning the water off. I've booked a visit for " + lead.slotDay + ' at ' + lead.slotTime + " so we can get eyes on it before it does any more damage.\n\nThe visit itself is free. Once we've seen what's going on I'll give you a fixed price for the repair before any work starts, so there are no surprises. If the leak gets worse before " + lead.slotDay + ", call us on the office number and we'll try to get to you sooner.";
  } else {
    middle = "Thanks for thinking of us for the deck and pergola. For a 5 by 4 metre deck with a pergola, most of our jobs land inside your " + lead.budget + " range depending on the timber you pick — the written quote I'll send this week breaks it down by material so you can compare like for like with the other quotes you're collecting.\n\nSpring is a good call, by the way: our spring diary is still open. If you'd rather talk it through at some point, I'm happy to — but email is fine, I'll keep everything in writing as you asked.";
  }
  const body =
    'Hi ' + lead.firstName + ',\n\n' + middle +
    '\n\nAnything else you want covered, just reply to this email.\n\nBest,\nTom\nHarland & Sons Remodeling\n(512) 555-0100';
  return { to: lead.name + ' <' + lead.email + '>', subject, body };
}

function summaryText(lead) {
  const slot = lead.slotDay
    ? 'Call booked ' + lead.slotDay + ' ' + lead.slotTime + '.'
    : 'No call asked for — ' + lead.firstName + ' prefers email.';
  return '<b>' + lead.name + '</b> — ' + lead.service.toLowerCase() + ', scored <b>' + lead.score + '/100</b>. ' +
    'Budget ' + lead.budget.toLowerCase() + '. Draft reply is in the office inbox and the lead is filed in the CRM. ' + slot;
}

/* What's already in the CRM and the diary before the demo starts. */
const SEED_CRM = [
  { name: 'Tom Alvarez', service: 'Roof repair', score: 74, status: 'Quoted' },
  { name: 'Jenna Park', service: 'Bathroom refit', score: 81, status: 'In talks' },
  { name: 'Marcus Lee', service: 'Driveway paving', score: 58, status: 'New' }
];

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const SEED_CAL = [
  { day: 'Monday', time: '9:00 AM', label: 'Site visit — Alvarez' },
  { day: 'Wednesday', time: '1:00 PM', label: 'Measure-up — Park' },
  { day: 'Friday', time: '11:30 AM', label: 'Supplier call' }
];
