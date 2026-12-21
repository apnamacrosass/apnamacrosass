// Student Earning Offers: the ONE file to edit.
//
// How to edit
// - Add, remove or change an offer by editing the objects below.
// - url: the link the "Start earning" button opens. It is the program's official page today.
//   To use your own affiliate or referral link, paste it into affiliateUrl; when affiliateUrl is
//   filled in, the button uses it instead of url. Only use referral links the program allows.
// - payoutMinUSD / payoutMaxUSD: estimates in US dollars, from the program's own published
//   information where it exists (see sourceUrl). Use null when the program publishes no figure.
// - regions: any of 'Worldwide', 'India', 'US', 'UK & Europe', 'Canada', 'Australia & NZ'.
//   'Worldwide' means open in most countries; each program still has its own eligibility rules.
// - checked: the date the payout and details were last checked against the source.
//
// Never write guaranteed or inflated earnings here. Every amount is an estimate and depends on
// eligibility, acceptance and successful completion.

export const OFFER_CATEGORIES = ['Internships and stipends', 'Research studies and testing', 'Freelancing', 'Tutoring', 'Competitions and prizes', 'Security research'];
export const OFFER_REGIONS = ['Worldwide', 'India', 'US', 'UK & Europe', 'Canada', 'Australia & NZ'];

export const OFFERS = [
  {
    id: 'gsoc', title: 'Google Summer of Code', provider: 'Google',
    category: 'Internships and stipends', regions: ['Worldwide'],
    description: 'Work with an open-source organisation on a real software project, guided by mentors, over the summer. Open to students and beginners in open source who are 18 or older.',
    payoutMinUSD: 750, payoutMaxUSD: 6600, payoutUnit: 'per project (stipend)',
    payoutNote: 'Set by project size and the country you live in. Paid through Payoneer in two parts after evaluations.',
    effort: '12+ weeks, part-time or full-time', skills: 'Programming, Git',
    url: 'https://summerofcode.withgoogle.com/', affiliateUrl: '',
    sourceUrl: 'https://developers.google.com/open-source/gsoc/help/student-stipends', checked: '2026-12-21',
  },
  {
    id: 'outreachy', title: 'Outreachy internships', provider: 'Outreachy (Software Freedom Conservancy)',
    category: 'Internships and stipends', regions: ['Worldwide'],
    description: 'Paid, remote three-month internships in open source and open science for people who face under-representation or discrimination in tech. Check the eligibility rules first.',
    payoutMinUSD: 7000, payoutMaxUSD: 7000, payoutUnit: 'per internship (stipend)',
    payoutNote: 'Paid in parts after successful mentor feedback. Each round depends on sponsor funding.',
    effort: '3 months, 30 hours a week', skills: 'Varies by project: code, docs, design, data',
    url: 'https://www.outreachy.org/', affiliateUrl: '',
    sourceUrl: 'https://www.outreachy.org/docs/internship/', checked: '2026-12-21',
  },
  {
    id: 'mlh', title: 'MLH Fellowship', provider: 'Major League Hacking',
    category: 'Internships and stipends', regions: ['Worldwide'],
    description: 'A remote programme where you build or contribute to software projects in small teams with mentors, like an internship.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'stipend',
    payoutNote: 'MLH does not publish an amount. It says the stipend depends on your track and country, and some fellows get university credit instead.',
    effort: '12 weeks', skills: 'Programming',
    url: 'https://fellowship.mlh.io/', affiliateUrl: '',
    sourceUrl: 'https://help.mlh.io/en/articles/646017', checked: '2026-12-21',
  },
  {
    id: 'prolific', title: 'Prolific research studies', provider: 'Prolific',
    category: 'Research studies and testing', regions: ['US', 'UK & Europe', 'Canada', 'Australia & NZ'],
    description: 'Take part in online studies run by university and industry researchers: surveys, experiments and AI evaluation tasks.',
    payoutMinUSD: 8, payoutMaxUSD: 12, payoutUnit: 'per hour of studies',
    payoutNote: 'Prolific requires researchers to pay at least $8 (£6) per hour and recommends $12 (£9). Study availability varies a lot and is not guaranteed.',
    effort: 'Flexible, a few minutes per study', skills: 'Careful reading, honesty',
    url: 'https://www.prolific.com/participants', affiliateUrl: '',
    sourceUrl: 'https://researcher-help.prolific.com/en/articles/445230-prolifics-payment-principles', checked: '2026-12-21',
  },
  {
    id: 'usertesting', title: 'UserTesting website and app tests', provider: 'UserTesting',
    category: 'Research studies and testing', regions: ['Worldwide'],
    description: 'Test websites and apps while speaking your thoughts aloud, so companies can improve them. The payout for each test is shown before you accept it.',
    payoutMinUSD: 3, payoutMaxUSD: 60, payoutUnit: 'per test',
    payoutNote: 'UserTesting does not publish a fixed rate; it depends on the test type and demand. Many tests take about 20 minutes. Most people get one or two tests a week.',
    effort: 'Flexible', skills: 'Clear spoken English, a microphone',
    url: 'https://www.usertesting.com/get-paid-to-test', affiliateUrl: '',
    sourceUrl: 'https://help.usertesting.com/hc/en-us/articles/11880240002845', checked: '2026-12-21',
  },
  {
    id: 'gor', title: 'Google Opinion Rewards', provider: 'Google',
    category: 'Research studies and testing', regions: ['India', 'US', 'UK & Europe', 'Canada', 'Australia & NZ'],
    description: 'Answer short surveys on your phone. On Android you get Google Play credit; on iPhone, PayPal money in some countries.',
    payoutMinUSD: 0.1, payoutMaxUSD: 1, payoutUnit: 'per survey',
    payoutNote: 'Surveys arrive irregularly, some screening questions pay nothing, and Play credit expires after a year.',
    effort: 'A minute or two per survey', skills: 'None',
    url: 'https://surveys.google.com/google-opinion-rewards/', affiliateUrl: '',
    sourceUrl: 'https://support.google.com/opinionrewards/answer/6322283', checked: '2026-12-21',
  },
  {
    id: 'upwork', title: 'Freelance projects on Upwork', provider: 'Upwork',
    category: 'Freelancing', regions: ['Worldwide'],
    description: 'Offer services such as web development, 3D modelling, data entry, design or writing to clients worldwide. You set your own rate and send proposals.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'per project',
    payoutNote: 'Earnings depend entirely on your skills, rate, reviews and clients. Upwork charges service fees, and new freelancers often take time to win a first job.',
    effort: 'Flexible', skills: 'A skill clients pay for, a portfolio',
    url: 'https://www.upwork.com/', affiliateUrl: '',
    sourceUrl: 'https://www.upwork.com/', checked: '2026-12-21',
  },
  {
    id: 'fiverr', title: 'Sell services on Fiverr', provider: 'Fiverr',
    category: 'Freelancing', regions: ['Worldwide'],
    description: 'Publish small fixed-price services ("gigs") such as logo design, video editing, 3D renders or code fixes, and deliver them to buyers.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'per order',
    payoutNote: 'You set your own prices; Fiverr keeps a commission. Orders are not guaranteed.',
    effort: 'Flexible', skills: 'A clear, deliverable skill',
    url: 'https://www.fiverr.com/start_selling', affiliateUrl: '',
    sourceUrl: 'https://www.fiverr.com/start_selling', checked: '2026-12-21',
  },
  {
    id: 'internshala', title: 'Internships on Internshala', provider: 'Internshala',
    category: 'Internships and stipends', regions: ['India'],
    description: 'Find paid internships and part-time work from Indian companies, many of them remote, in tech, design, marketing and more.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'per month (stipend)',
    payoutNote: 'Each listing shows its own stipend; some internships are unpaid, so check before you apply.',
    effort: '1 to 6 months', skills: 'Varies by listing',
    url: 'https://internshala.com/', affiliateUrl: '',
    sourceUrl: 'https://internshala.com/', checked: '2026-12-21',
  },
  {
    id: 'preply', title: 'Teach online with Preply', provider: 'Preply',
    category: 'Tutoring', regions: ['Worldwide'],
    description: 'Tutor a language or school subject one-to-one over video. You set your hourly price after your profile is approved.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'per lesson',
    payoutNote: 'You choose your rate; Preply takes a commission that is higher on first lessons. Students are not guaranteed.',
    effort: 'Flexible', skills: 'Fluency in what you teach',
    url: 'https://preply.com/en/teach', affiliateUrl: '',
    sourceUrl: 'https://preply.com/en/teach', checked: '2026-12-21',
  },
  {
    id: 'kaggle', title: 'Kaggle competitions', provider: 'Kaggle (Google)',
    category: 'Competitions and prizes', regions: ['Worldwide'],
    description: 'Solve real machine-learning and data-science problems. Most competitions are for learning; some offer prize money for the top teams.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'prize, top finishers only',
    payoutNote: 'Only the best few teams in prize competitions win money. Treat it as learning and a portfolio first.',
    effort: 'Weeks to months', skills: 'Python, machine learning',
    url: 'https://www.kaggle.com/competitions', affiliateUrl: '',
    sourceUrl: 'https://www.kaggle.com/competitions', checked: '2026-12-21',
  },
  {
    id: 'devpost', title: 'Online hackathons on Devpost', provider: 'Devpost',
    category: 'Competitions and prizes', regions: ['Worldwide'],
    description: 'Join online hackathons, build a project in a team and submit it. Many hackathons have cash prizes, credits or swag.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'prize, winners only',
    payoutNote: 'Each hackathon lists its own prizes and rules; most participants do not win money.',
    effort: 'A weekend to a few weeks', skills: 'Building and teamwork',
    url: 'https://devpost.com/hackathons', affiliateUrl: '',
    sourceUrl: 'https://devpost.com/hackathons', checked: '2026-12-21',
  },
  {
    id: 'hackerone', title: 'Bug bounties on HackerOne', provider: 'HackerOne',
    category: 'Security research', regions: ['Worldwide'],
    description: 'Find and responsibly report security bugs in programs that invite researchers. Only test what a program\'s published scope allows.',
    payoutMinUSD: null, payoutMaxUSD: null, payoutUnit: 'per valid report',
    payoutNote: 'Paid only for valid, in-scope, first-found reports, at amounts each program sets. Requires strong security skills; many reports earn nothing.',
    effort: 'Flexible', skills: 'Web security, ethics',
    url: 'https://www.hackerone.com/hackers', affiliateUrl: '',
    sourceUrl: 'https://www.hackerone.com/hackers', checked: '2026-12-21',
  },
];
