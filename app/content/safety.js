// Safety information. Every number and fact here was checked on official Government of Alberta pages on 2026-12-02.
// Re-check all of it in the launch-day Current-Source gate.
export const SAFETY_CHECKED_AT = '2026-12-02';

export const EMERGENCY = Object.freeze({ label: 'Immediate danger — call 911', tel: '911' });

export const HELPLINES = Object.freeze([
  { name: 'Family Violence Info Line', detail: '24/7, confidential. Phone help in more than 170 languages. You can also text.', tel: '310-1818', sms: '310-1818', source: 'https://www.alberta.ca/family-violence-find-supports' },
  { name: '211 Alberta', detail: 'If you are not sure who to call or what service you need.', tel: '211', source: 'https://www.alberta.ca/family-violence' },
  { name: 'Abuse Helpline', detail: 'Toll-free.', tel: '1-855-443-5722', source: 'https://www.alberta.ca/family-violence' },
  { name: 'Child Abuse Hotline', detail: 'If a child is being harmed.', tel: '1-800-387-5437', source: 'https://www.alberta.ca/family-violence' },
  { name: 'Men’s Helpline', detail: 'Toll-free.', tel: '1-833-327-6367', source: 'https://www.alberta.ca/family-violence' },
  { name: 'Mental Health Helpline', detail: 'Toll-free.', tel: '1-877-303-2642', source: 'https://www.alberta.ca/family-violence' }
]);

export const PROTECTION_ORDERS = Object.freeze([
  {
    name: 'Emergency Protection Order (EPO)',
    simple: 'A fast court order for family violence. It can tell a family member not to contact you and to stay away from your home, school or work. Police enforce it.',
    who: 'You or another family member can apply. Police can also apply for you.',
    how: [
      'Any time: call your local police or RCMP and say you need an Emergency Protection Order.',
      'Weekdays 8:15 am – 4 pm: apply in person at any Alberta Court of Justice.',
      'Evenings, nights, weekends and holidays: you may be able to apply by phone through the Edmonton or Calgary hearing office. Alberta’s EPO page explains who qualifies and how.',
      'Legal Aid Alberta can also help you apply.'
    ],
    after: 'A judge must review an EPO within 9 working days. A judge can replace it with a King’s Bench protection order.',
    source: 'https://www.alberta.ca/get-emergency-protection-order'
  },
  {
    name: 'King’s Bench protection order',
    simple: 'A protection order from the Court of King’s Bench when the need is serious but may be less urgent than an EPO.',
    who: 'For family violence situations. The other person is given notice of the application.',
    how: ['Applied for in the Court of King’s Bench.'],
    after: '',
    source: 'https://www.alberta.ca/restraining-protection-orders'
  },
  {
    name: 'Restraining order (family violence)',
    simple: 'A King’s Bench order for people who lived together in a relationship and fear for their physical safety.',
    who: 'The other person does not need to be told before you apply.',
    how: ['Applied for in the Court of King’s Bench during regular court hours.'],
    after: 'Usually lasts 3 months, or longer if necessary. A review date is set.',
    source: 'https://www.alberta.ca/restraining-protection-orders'
  }
]);

export const SAFETY_NOTES = Object.freeze([
  'Ending a relationship can be the most dangerous time. The Family Violence Info Line can help you make a safety plan.',
  'If someone checks your phone, use “Quick exit” at the top of every screen. It leaves this app right away.',
  'This app keeps nothing unless you choose to save, and saved information is locked with your own passphrase.'
]);
