import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "sv";

const STORAGE_KEY = "tappass.lang";

type Dict = {
  meta: { title: string; description: string; merchantTitle: string; merchantDescription: string; homeDescription: string };
  common: { langLabel: string; en: string; sv: string; home: string };
  nav: { home: string; login: string; orderKit: string; links: { href: string; label: string }[] };
  offer: {
    label: string;
    sr: string;
    items: string[];
    /** Vilken av raderna i items som ska synas mest. */
    loud: number;
    ends: string;
    timer: string;
    days: string;
    day: string;
    hours: string;
    minutes: string;
    cta: string;
    pause: string;
    play: string;
    heroTag: string;
    pilotSub: string;
    footnote: string;
    ctaEyebrow: string;
    ctaTitle: readonly [string, string];
    ctaBody: string;
  };
  hero: {
    eyebrow: string;
    title: readonly [string, string, string];
    subtitle: string;
    cta: string;
    seeHow: string;
    tags: string[];
    chipTap: string;
    chipPlus: string;
    chipUpdated: string;
  };
  wallets: {
    eyebrow: string;
    title: string;
    body: string;
    listLabel: string;
    items: { name: string; tag: string; body: string; alt: string; note?: string }[];
  };
  socialProof: { caption: string; cafes: string[] };
  problem: { eyebrow: string; title: string; quote: string; items: { title: string; body: string }[] };
  how: { eyebrow: string; title: string; steps: { n: string; title: string; body: string }[] };
  product: {
    eyebrow: string;
    title: string;
    tabs: { id: string; label: string }[];
    stamp: { title: string; items: string[] };
    app: { title: string; items: string[] };
    panel: { title: string; items: string[] };
    stampCaption: string;
    stampAlt: string;
    appShots: { label: string; alt: string }[];
    panelShots: { label: string; alt: string }[];
    stampCard: string;
    cards: { n: string; f: number }[];
  };
  pricing: {
    eyebrow: string;
    title: string;
    popular: string;
    vat: string;
    volumeTitle: string;
    footnote: string;
    tiers: {
      name: string;
      price: string;
      sub: string;
      features: string[];
      cta: string;
      featured: boolean;
      volume?: { range: string; price: string }[];
    }[];
  };
  compare: {
    eyebrow: string;
    title: string;
    feature: string;
    paper: string;
    tappass: string;
    yes: string;
    no: string;
    rows: { feature: string; paper: string; tappass: string }[];
  };
  faq: { eyebrow: string; title: string; items: { q: string; a: string }[] };
  customers: {
    eyebrow: string;
    title: string;
    body: string;
    android: string;
    ios: string;
    alts: { home: string; celebrate: string; stamp: string };
    whatHappens: {
      eyebrow: string;
      title: string;
      steps: { n: string; title: string; body: string }[];
    };
  };
  cta: {
    title: string[];
    body: string;
    email: string;
    submit: string;
    thanks: string;
    call: string;
    trialEyebrow: string;
    fields: {
      name: string;
      cafe: string;
      address: string;
      contactMethod: string;
      contactEmail: string;
      contactPhone: string;
      contactValueEmail: string;
      contactValuePhone: string;
    };
    fine: string;
  };
  footer: {
    tagline: string;
    legal: string;
    merchantLink: string;
    city: string;
    columns: { title: string; links: string[] }[];
  };
  merchantDemo: {
    eyebrow: string;
    title: string;
    body: string;
    bullets: string[];
    alts: { redeem: string; redeemed: string; stamp: string; panel: string };
    panelCaption: string;
  };
  merchantPage: {
    title: string;
    description: string;
    eyebrow: string;
    signIn: string;
    signInHelp: string;
    store: string;
    pin: string;
    signingIn: string;
    tryAgainIn: (s: number) => string;
    wrongPin: string;
    signInFailed: string;
    needHelp: string;
    logOut: string;
    connectionLost: string;
    redeemEyebrow: string;
    enterCode: string;
    enterCodeHelp: string;
    redeeming: string;
    confirm: string;
    codeWrongCafe: string;
    noMatch: string;
    genericErr: string;
    todaysStats: string;
    refresh: string;
    today: string;
    thisWeek: string;
    thisMonth: string;
    pendingStat: string;
    stampsPerDay: string;
    last: string;
    noStamps: string;
    pending: string;
    noSaved: string;
    redeemBtn: string;
    forMerchants: string;
    redeemed: string;
    rewardRegistered: string;
    justNow: string;
    minAgo: (m: number) => string;
    hourAgo: (h: number) => string;
    dayAgo: (d: number) => string;
    loginName: string; wrongLogin: string; locked: (n: number) => string; signedOut: string;
    settings: string; cooldownTitle: string; cooldownHelp: string; hours: string; minutes: string; seconds: string;
    current: string; save: string; saving: string; saved: string; cooldownInvalid: string;
    loginTitle: string; newLogin: string; currentPin: string; loginHint: string; changeName: string;
    loginTaken: string; badPin: string; loginSaved: string;
    pinTitle: string; newPin: string; repeatPin: string; changePin: string; pinMismatch: string;
    pinSixDigits: string; weakPin: string; pinChanged: string;
    campaignTitle: string; campaignHelp: string; campaignTerms: string;
    bonusStamps30d: string; activeBonuses: string; newCustomers30d: string; carriedOver30d: string;
    bonusStampsTotal: (n: number) => string; campaignNotes: (n: number | null) => string; campaignErr: string;
    inviteNewCustomers30d: string;
    chainTitle: (name: string) => string; chainHelp: string; chainLoadErr: string;
    chainView: string; chainBack: string; chainViewing: (name: string) => string; chainViewExpired: string;
    chainCodes: (name: string) => string; chainPart: (name: string) => string;
    chainOwnCard: string; chainInactive: string; chainStore: string;
    chainStamps7d: string; chainStamps30d: string; chainCustomers30d: string; chainCustomersNote: string; chainRedeemed30d: string;
    chain7d: string; chain30d: string; chainCustomersShort: string; chainRedeemedShort: string;
    chainLastStamp: string; chainToday: string; chainNotFound: string; chainManagedHours: string;
    chainRewardManaged: (name: string) => string; chainBirthdayManaged: (name: string) => string; chainMinOrderManaged: (name: string) => string;
    chainProfileManaged: string; chainManagedError: string;
    quietTitle: string; quietHelp: string; quietActiveNow: string; quietNotNow: string; quietNone: string;
    quietPeriod: (n: number) => string; quietFrom: string; quietTo: string; quietDays: string[];
    quietAllDays: string; quietRemove: string; quietAdd: string; quietMax: string; quietEmpty: string;
    quietSave: string; quietSaved: string; quietUnsaved: string; quietInvalid: string;
    quietVisits30d: string; quietVisitsTotal: string; quietNotes: string; quietErr: string;
    recentTitle: string; recentHelp: string; recentEmpty: string;
    viaTap: string; viaCode: string; yesterday: string;
    minOrderTitle: string; minOrderHelp: string; minOrderErr: string; minOrderLabel: string; minOrderPlaceholder: string;
    minOrderHint: string; minOrderPreview: string; minOrderNone: string; minOrderInvalid: string; minOrderSave: string; minOrderSaveErr: string;
    tiersTitle: string; tiersHelp: string; tiersValueHelp: string;
    mainReward: (n: number) => string; mainRewardNote: string; mainRewardValue: string;
    tierStamps: string; tierStampOption: (n: number) => string;
    tierText: string; tierPlaceholder: string; tierValue: string; valuePlaceholder: string;
    rewardValueInvalid: string; tiersEmpty: string;
    tierAdd: string; tiersMax: string; tiersSave: string; tiersInvalid: string;
    tiersErr: string; tiersRedeemed30d: string; handOut: (r: string) => string;
    birthdayTitle: string; birthdayHelp: string; birthdayErr: string; birthdayOffer: string;
    birthdayGift: string; birthdayGiftPlaceholder: string; birthdayValue: string;
    birthdaySave: string; birthdayTextInvalid: string; birthdayValueInvalid: string; birthdaySaveErr: string;
    birthdayRedeemed30d: string; birthdayRedeemedTotal: string; birthdayUpcoming30d: string;
    birthdayExpired: string;
    guestsTitle: string; guestsHelp: string; guestsErr: string; guestsNoVisits: string;
    guestsFromVisits: (n: number) => string; guestsCustomers: (n: number) => string;
    levelGold: string; levelSilver: string; levelBronze: string;
    weekdays: string[]; weekdaysPlural: string[];
    insightsTitle: string; insightsHelp: string; insightsErr: string;
    insightReturning: string; insightReturningCaption: (repeat: number, customers: number) => string;
    insightNoVisits: string; insightGap: string; insightDays: (n: number) => string; insightNoGap: string;
    insightVisits: string; insightLast90: string; heatmapTitle: string;
    heatmapCell: (day: string, hour: number, stamps: number) => string;
    insightBusiest: (days: string, hour: number) => string;
    tipsTitle: string; tipsEmpty: string; tipLapsed: (count: number) => string;
    tipUnclaimed: (count: number) => string; tipReturnLow: (rate: number, hasTiers: boolean) => string;
    tipQuietDay: (days: string, share: number) => string; tipNoValue: string;
    lapsedTitle: string; lapsedHelp: string; lapsedErr: string; lapsedEmpty: string;
    lapsedVisits: (n: number) => string;
    lapsedDetail: (gapDays: number, daysSince: number, lastVisit: string, cardStamps: number, stampsNeeded: number) => string;
    winbackSentChip: (date: string) => string; winbackGive: (n: number) => string;
    winbackAllSent: string; winbackConfirm: (n: number) => string; winbackYes: string; winbackCancel: string;
    winbackSuccess: (sent: number, date: string) => string; winbackErr: string;
    winbackSummary: (sent: number, returned: number) => string;
    reportTitle: string; reportErr: string; reportMonth: string; reportInProgress: string;
    reportChange: (current: number, previous: number, previousMonth: string) => string; reportNew: string;
    reportVisits: string; reportCustomers: string; reportCustomerSplit: (newCustomers: number, returning: number) => string;
    reportStamps: string; reportExtraStamps: (n: number) => string; reportRewards: string;
    reportRewardValue: (value: string) => string; reportBusiestLabel: string;
    reportBusiest: (days: string, hour: number) => string; reportEmpty: string; reportPrint: string;
    profileTitle: string; profileHelp: string;
    profileReadonly: (name: string, city: string, stamps: number) => string;
    profileType: string; profileTypePlaceholder: string; profileArea: string; profileAreaPlaceholder: string;
    profileReward: string; profileRewardHelp: string; profileRewardShort: string; profileRewardShortHelp: string;
    profileColor: string; profileColorHex: string; profilePreview: string;
    profileLogo: string; profileLogoUpload: string; profileLogoRemove: string; profileLogoUploading: string;
    profileLogoTooLarge: string; profileLogoErr: string;
    profileAddress: string; profileAddressPlaceholder: string;
    profileDescription: string; profileDescriptionHelp: string;
    profileWebsite: string; profileWebsitePlaceholder: string; profileWebsiteInvalid: string;
    profileInstagram: string; profileInstagramPlaceholder: string; profileInstagramInvalid: string;
    profileHours: string; profileHoursHelp: string; profileAddHours: string; profileHoursMax: string;
    profileSave: string; profileCheckField: string; profileErr: string;
  };
  notFound: { title: string; body: string; goHome: string };
  errorPage: { title: string; body: string; retry: string; goHome: string };
};

// ─────────────────────────── ENGLISH ───────────────────────────
export const EN: Dict = {
  meta: {
    title: "TapPass — Tap. Stamp. Done.",
    description: "Digital stamp card for cafés and shops. No POS integration, no app for the store.",
    merchantTitle: "TapPass for merchants — Sign in",
    merchantDescription: "The merchant panel for connected TapPass stores.",
    homeDescription:
      "Digital stamp card for cafés and shops. Customers tap their phone on the stamp and save the card in Google Wallet, Apple Wallet or the TapPass app. Try it free for 30 days.",
  },
  common: {
    langLabel: "Language",
    en: "English",
    sv: "Swedish",
    home: "Home",
  },
  nav: {
    home: "TapPass — home",
    login: "Log in",
    orderKit: "Start free trial",
    links: [
      { href: "#how-it-works", label: "How it works" },
      { href: "#for-merchants", label: "For merchants" },
      { href: "#for-you", label: "For you" },
      { href: "#pricing", label: "Pricing" },
      { href: "#faq", label: "FAQ" },
    ],
  },
  offer: {
    label: "Offer",
    sr: "Restaurants, cafés and other shops that join TapPass by 31 January 2027 get their first two months free.",
    items: ["Get 2 months free", "Do you run a restaurant, café or shop?", "Join by 31 January", "No commitment"],
    loud: 0,
    ends: "Ends in",
    timer: "Time left of the offer",
    days: "days",
    day: "day",
    hours: "hours",
    minutes: "minutes",
    cta: "Join now",
    pause: "Pause the scrolling text",
    play: "Start the scrolling text",
    heroTag: "✓ 2 months free",
    pilotSub: "Your first 2 months, if you join by 31 January",
    footnote:
      "Join by 31 January 2027 and your first two months are free, instead of 30 days. Start fee SEK 200 (one-time, incl. VAT) per location – for chains, one start fee for the whole chain. It covers administration, setup of the merchant panel, the stamp and a kickoff meeting of about 15 minutes, and is billed on the first invoice after the two free months. No commitment. Store equals SEK 367/month excl. VAT.",
    ctaEyebrow: "Offer until 31 January",
    ctaTitle: ["Join now.", "Get 2 months free."] as const,
    ctaBody:
      "Order by 31 January and your first two months are free. No card details. No commitment. If you continue, a one-time start fee of SEK 200 incl. VAT per location (one for a whole chain) is billed on the first invoice after the free months.",
  },
  hero: {
    eyebrow: "Digital stamp card for cafés and shops",
    title: ["Tap", " Stamp", " Done"] as const,
    subtitle:
      "Customers tap their phone on the stamp at the till and get their stamp card in Google Wallet, Apple Wallet or the TapPass app. You follow everything in the web panel — no POS integration.",
    cta: "Start free trial",
    seeHow: "See how it works",
    tags: ["✓ 30-day free pilot", "✓ No commitment", "✓ Data stored in the EU"],
    chipTap: "Tap the stamp",
    chipPlus: "+1 stamp",
    chipUpdated: "Stamp card updated",
  },
  wallets: {
    eyebrow: "The customer chooses",
    title: "No app needed. But there is one.",
    body: "The customer taps their phone on the stamp and saves the stamp card in Google Wallet or Apple Wallet. The card updates by itself with every stamp. Anyone who wants more can get the TapPass app and bring their stamps along.",
    listLabel: "The stamp card in Google Wallet, Apple Wallet and the TapPass app",
    items: [
      {
        name: "Google Wallet",
        tag: "For Android",
        body: "One tap saves the card. It updates by itself with every stamp.",
        alt: "Brasserie Jernet's stamp card in Google Wallet with 1 of 9 stamps",
      },
      {
        name: "Apple Wallet",
        tag: "For iPhone",
        body: "The same card on iPhone, with a notification when the reward is ready.",
        alt: "Illustration of Brasserie Jernet's stamp card in Apple Wallet with 1 of 9 stamps",
        note: "Illustration",
      },
      {
        name: "The TapPass app",
        tag: "For those who want more",
        body: "All your cards in one place, guest levels, the Daily Wheel and how much you've saved.",
        alt: "The TapPass app: Your cards with stamp cards, savings and levels",
      },
    ],
  },
  socialProof: {
    caption: "Stores that have already ditched paper stamp cards",
    cafes: ["Miyabi", "Brasserie Jernet"],
  },
  problem: {
    eyebrow: "The problem",
    title: "Paper\u00ADstamp\u00ADcards are broken.",
    quote: "\u201CA stamp card that actually works — for you and your customers.\u201D",
    items: [
      {
        title: "Customers lose them.",
        body:
          "Found three months later in a jacket pocket, coffee-stained. Or never seen again at all.",
      },
      {
        title: "The stamp runs out. Ink smears. It takes 30 seconds in the rush.",
        body:
          "And every second at the till during lunch rush is one second too many.",
      },
      {
        title: "And you know nothing about who actually comes back.",
        body:
          "How many regulars do you have? Who hasn't been in for a month? You're guessing.",
      },
    ],
  },
  how: {
    eyebrow: "How it works",
    title: "Three steps. One tap. Done.",
    steps: [
      {
        n: "01",
        title: "You get your TapPass stamp",
        body:
          "Place it by the till. No POS integration. No cables. It just sits there.",
      },
      {
        n: "02",
        title: "The customer taps their phone on the stamp",
        body:
          "The right stamp is added in a second. Without the app, the card opens in the browser and the customer saves it in Google Wallet or Apple Wallet. With the TapPass app, the stamp lands there.",
      },
      {
        n: "03",
        title: "The reward is redeemed when the card is full",
        body:
          "Staff hold the store's stamp to the customer's phone and the reward is redeemed. A 6-digit code works as a backup. No paper cards to lose.",
      },
    ],
  },
  product: {
    eyebrow: "The product",
    title: "Three parts. One experience.",
    tabs: [
      { id: "stamp", label: "TapPass stamp" },
      { id: "app", label: "Customer app" },
      { id: "panel", label: "Merchant panel" },
    ],
    stamp: {
      title: "One stamp. Nothing else.",
      items: [
        "NFC chip built into the stamp — tap, done.",
        "Compact and robust, in TapPass lime green. The TapPass logo is engraved on the surface.",
        "No batteries. No power. No wifi connection.",
        "All statistics reach you via our web panel.",
      ],
    },
    app: {
      title: "Your stamp cards, on your phone.",
      items: [
        "Tap your phone on the stamp and the stamp lands on your card.",
        "Several rewards per place — save the reward and redeem it when you like.",
        "Guest levels Bronze, Silver and Gold per place.",
        "The Daily Wheel: a chance of a free double stamp.",
        "The \u201CSaved\u201D counter shows how many kronor you've saved.",
        "Places with opening hours, rewards and a map link.",
        "One shared card for chains. Free app for iPhone and Android.",
      ],
    },
    panel: {
      title: "Everything the store needs, in the browser.",
      items: [
        "Live statistics per day, week and month",
        "Redeem with the stamp and see \u201CLast redeemed\u201D",
        "Quiet hours: double stamps at quiet times you choose",
        "Guest levels for your regulars",
        "Insights and \u201CWin back\u201D: give lapsed regulars a double stamp",
        "Monthly report you can print as a PDF",
        "Edit your profile yourself: logo, opening hours, description",
        "For chains: a main account with an overview of all places",
      ],
    },
    stampCaption: "Illustration",
    stampAlt: "Illustration of the lime-green TapPass stamp with a dark ring and top",
    appShots: [
      { label: "Your cards", alt: "The TapPass app: Your cards with stamp cards, savings and levels" },
      { label: "The stamp", alt: "The TapPass app right after a tap: double stamp at Café Blåklint" },
      { label: "Daily Wheel", alt: "The TapPass app: the Daily Wheel" },
      { label: "Places", alt: "The TapPass app: list of places" },
    ],
    panelShots: [
      { label: "Redeem", alt: "The TapPass merchant panel: redeem card and the Last redeemed list" },
      { label: "Regulars", alt: "The TapPass merchant panel: regulars at Gold, Silver and Bronze" },
      { label: "Insights", alt: "The TapPass merchant panel: Insights, Win back and Monthly report" },
    ],
    stampCard: "Stamp card",
    cards: [
      { n: "Café 1", f: 7 },
      { n: "Restaurant 1", f: 4 },
      { n: "Barber 1", f: 9 },
    ],
  },
  pricing: {
    eyebrow: "Pricing",
    title: "One simple price tag. No surprises.",
    popular: "Popular",
    vat: "incl. VAT",
    volumeTitle: "Price per location",
    footnote:
      "Start fee SEK 200 (one-time, incl. VAT) per location – for chains, one start fee for the whole chain. It covers administration, setup of the merchant panel, the stamp and a kickoff meeting of about 15 minutes, and is billed on the first invoice after the 30-day free trial. No commitment. Store equals SEK 367/month excl. VAT.",
    tiers: [
      {
        name: "Pilot",
        price: "0 kr",
        sub: "30-day free pilot",
        features: ["1 stamp", "Full app access", "Analytics", "No card details"],
        cta: "Start free trial",
        featured: false,
      },
      {
        name: "Store",
        price: "459 kr/month",
        sub: "Per location",
        features: [
          "1 stamp",
          "Unlimited taps",
          "Campaigns with double stamps",
          "Regulars and insights",
          "Swedish support",
        ],
        cta: "Get started",
        featured: true,
      },
      {
        name: "Chain",
        price: "from 319 kr/month",
        sub: "From 2 locations under the same name or group, one shared stamp card",
        features: [
          "All Store features",
          "Main account with an overview of all locations",
          "One stamp card for all locations",
          "Dedicated contact",
        ],
        volume: [
          { range: "2–4 locations", price: "399 kr/month per location" },
          { range: "5–9 locations", price: "359 kr/month per location" },
          { range: "10+ locations", price: "319 kr/month per location" },
        ],
        cta: "Contact us",
        featured: false,
      },
    ],
  },
  compare: {
    eyebrow: "Compare",
    title: "TapPass vs. the paper card.",
    feature: "Feature",
    paper: "Paper stamp card",
    tappass: "TapPass",
    yes: "yes",
    no: "no",
    rows: [
      { feature: "Customer loses the card", paper: "yes", tappass: "no" },
      { feature: "You see who comes back", paper: "no", tappass: "yes" },
      { feature: "POS integration required", paper: "no", tappass: "no" },
      { feature: "Time per stamp", paper: "20–30 s", tappass: "1 s" },
      { feature: "Works without power", paper: "yes", tappass: "yes" },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: "Common questions.",
    items: [
      {
        q: "Does it work with iPhone?",
        a: "Yes. The customer holds the top of the unlocked iPhone to the stamp and taps the link that appears. The card is saved in Apple Wallet, no app needed. On iPhone X and older the TapPass app is needed: there the customer taps the scan button.",
      },
      {
        q: "What happens if the customer doesn't have the app?",
        a: "No app is needed. The phone opens the stamp card in the browser, and one tap saves it in Google Wallet or Apple Wallet. If the customer gets the app later, the stamps can be moved there. No sign-up, no email.",
      },
      {
        q: "How do you prevent cheating?",
        a: "A stamp registers when the phone reads the store's NFC stamp — there is no QR code to photograph. You decide how long a customer must wait before the next stamp, and every stamp and redemption shows up in the panel right away. Without the app, a customer gets at most one stamp per day with you.",
      },
      {
        q: "How long does it take to get started?",
        a: "The stamp arrives by post within 2–4 business days. We set up your store with its name and the number of stamps per card. Then you log in to the panel and add your reward, logo and opening hours. About ten minutes total.",
      },
      {
        q: "What does the stamp cost if it breaks?",
        a: "The first stamp is included in the start fee. A replacement stamp costs 249 kr incl. VAT.",
      },
      {
        q: "Can I have several stamps in the same store?",
        a: "Yes. Some locations want one by the till and one by another counter. All stamps in the same store fill the same stamp card.",
      },
      {
        q: "How does it work with multiple locations?",
        a: "On the Chain plan (from 2 locations) you get a main account with an overview of all locations in our web panel. Customers see the same stamp card in all your locations, or separate ones per location — you choose.",
      },
      {
        q: "Is it GDPR-safe?",
        a: "Yes. Customer data is stored in Stockholm. We only collect what's needed for stamping — no name or email required. If a customer wants their data deleted, we take care of it.",
      },
      {
        q: "What happens if I want to cancel?",
        a: "No commitment. Cancel any time, month to month. The stamp belongs to us and is returned within 30 days. If it is not returned, we charge 249 kr incl. VAT.",
      },
      {
        q: "Can I have my own logo on the stamp?",
        a: "No. The stamp carries the TapPass logo only. Your store's name and logo are shown on the customer's stamp card instead.",
      },
    ],
  },
  customers: {
    eyebrow: "For you",
    title: "Are you a customer — not a store?",
    body:
      "Tap your phone on the stamp at the till in a connected store and you get a stamp card. Save it in Google Wallet or Apple Wallet, or collect in the free TapPass app. No account needed — your stamps are tied to your phone.",
    android: "Download for Android",
    ios: "Download for iPhone",
    alts: {
      home: "The TapPass app: Your cards",
      celebrate: "The TapPass app: The card is full!",
      stamp: "Illustration of the TapPass stamp",
    },
    whatHappens: {
      eyebrow: "What happens when you tap",
      title: "Three steps, from tap to reward.",
      steps: [
        {
          n: "01",
          title: "Tap the stamp at the till",
          body: "Hold your phone to the TapPass stamp. Without the app, your stamp card opens in the browser and you can save it in Google Wallet or Apple Wallet. In the iPhone app you can also tap the scan button.",
        },
        {
          n: "02",
          title: "Collect stamps",
          body: "Every stamp takes you closer to a reward. In the app you can also climb the Bronze, Silver and Gold levels and spin the Daily Wheel for a chance of a double stamp.",
        },
        {
          n: "03",
          title: "Redeem",
          body: "Redeem the reward with the store's stamp against your phone. The 6-digit code works as a backup.",
        },
      ],
    },
  },
  cta: {
    title: ["Start your free trial today.", "Stamp your first customer tomorrow."],
    body: "30-day free trial. No card details. No commitment. If you continue, a one-time start fee of SEK 200 incl. VAT per location (one for a whole chain) is billed on the first invoice after the trial.",
    email: "you@email.com",
    submit: "Order →",
    thanks: "Thanks! ✓",
    call: "Prefer to talk to a human? Call 073-536 28 68 or email",
    trialEyebrow: "30-day free trial",
    fields: {
      name: "Your name",
      cafe: "Café / store name",
      address: "Shipping address",
      contactMethod: "Preferred contact",
      contactEmail: "Email",
      contactPhone: "Phone",
      contactValueEmail: "you@email.com",
      contactValuePhone: "+46 70 123 45 67",
    },
    fine: "By submitting you agree to be contacted about your trial. No card required, cancel anytime.",
  },
  footer: {
    tagline: "Digital stamp card for cafés and shops. No POS integration, no app for the store.",
    legal: "© 2026 Folde.AI AB · Org. no. 559573-1372 · tappass.se · Made in Sweden 🇸🇪",
    merchantLink: "Are you a connected store? Log in →",
    city: "Stockholm",
    columns: [
      { title: "Product", links: ["How it works", "The stamp", "App", "Merchant panel", "Pricing"] },
      { title: "Company", links: ["About us", "Contact"] },
      { title: "Legal", links: ["Privacy Policy", "Terms of Use", "Purchase Terms"] },
    ],
  },
  merchantDemo: {
    eyebrow: "Redeeming at the till",
    title: "Redeemed in about three seconds.",
    body:
      "The customer taps Redeem in the app. Staff hold the store's own TapPass stamp to the customer's phone — done. The 6-digit code in the panel is only a backup.",
    bullets: [
      "\u201CLast redeemed\u201D in the panel shows every redemption from the last 24 hours, with Stamp or Code and the time, so staff can see it's live",
      "If the store has set a value, the customer sees e.g. \u201CSaved 55 kr\u201D",
      "No extra hardware — the stamp at the till does the job",
    ],
    alts: {
      redeem: "The TapPass app: Hold the phone to the stamp",
      redeemed: "The TapPass app: Redeemed! Redeemed with the stamp, saved 55 kr",
      stamp: "The TapPass stamp",
      panel: "The TapPass merchant panel: Last redeemed list with a new redemption",
    },
    panelCaption: "Merchant panel",
  },
  merchantPage: {
    title: "TapPass for merchants — Sign in",
    description: "The merchant panel for connected TapPass stores.",
    eyebrow: "TAPPASS FOR MERCHANTS",
    signIn: "Sign in",
    signInHelp: "Use your login name and PIN.",
    store: "Store",
    pin: "PIN",
    signingIn: "Signing in…",
    tryAgainIn: (s: number) => `Try again in ${s} s`,
    wrongPin: "Wrong PIN",
    signInFailed: "Sign-in failed",
    needHelp: "Need help? Contact TapPass support.",
    logOut: "Log out",
    connectionLost: "Connection lost — retrying…",
    redeemEyebrow: "REDEEM A CUSTOMER",
    enterCode: "Enter reward code",
    enterCodeHelp: "Most customers redeem by holding their phone against your TapPass stamp. If that doesn't work, ask them to tap “Show code” and enter it here.",
    redeeming: "Redeeming…",
    confirm: "Confirm redemption",
    codeWrongCafe: "This code belongs to another store",
    noMatch: "No saved reward matches this code",
    genericErr: "Something went wrong",
    todaysStats: "Today's stats",
    refresh: "REFRESH",
    today: "Today",
    thisWeek: "This week",
    thisMonth: "This month",
    pendingStat: "Pending",
    stampsPerDay: "Stamps per day",
    last: "last",
    noStamps: "No stamps yet.",
    pending: "Pending rewards",
    noSaved: "No saved rewards right now.",
    redeemBtn: "Redeem",
    forMerchants: "TapPass for merchants",
    redeemed: "Redeemed!",
    rewardRegistered: "The reward is registered",
    justNow: "just now",
    minAgo: (m: number) => `${m} min ago`,
    hourAgo: (h: number) => `${h} ${h === 1 ? "hour" : "hours"} ago`,
    dayAgo: (d: number) => `${d} ${d === 1 ? "day" : "days"} ago`,
    loginName: "Login name", wrongLogin: "Wrong login name or PIN.",
    locked: (n: number) => `Too many failed attempts. Try again in ${n} min.`,
    signedOut: "You've been signed out. Please sign in again.",
    settings: "Settings", cooldownTitle: "Time between stamps",
    cooldownHelp: "How long a customer must wait before their next stamp at your store. Minimum 10 seconds, maximum 24 hours.",
    hours: "Hours", minutes: "Minutes", seconds: "Seconds", current: "Current", save: "Save", saving: "Saving…", saved: "Saved",
    cooldownInvalid: "Choose between 10 seconds and 24 hours.",
    loginTitle: "Login name", newLogin: "New login name", currentPin: "Current PIN",
    loginHint: "3–32 characters: a–z, 0–9, dot, hyphen or underscore. The store name customers see does not change.",
    changeName: "Change name", loginTaken: "That name is taken.", badPin: "Wrong PIN.",
    loginSaved: "Saved. Use the new name next time you sign in.",
    pinTitle: "PIN code", newPin: "New PIN", repeatPin: "Repeat new PIN", changePin: "Change PIN",
    pinMismatch: "The PINs don't match.", pinSixDigits: "The new PIN must be exactly 6 digits.",
    weakPin: "Choose a harder PIN – not 111111, 123456 or similar.",
    pinChanged: "PIN changed. Other devices have been signed out.",
    campaignTitle: "Campaign stamps",
    campaignHelp: "Stamps TapPass hands out in the customer app: double stamps from the daily wheel (when a customer wins and picks your store, their next stamp with you counts as two) and Invite a friend (when an invited new customer collects their first stamp with you, both the new customer and the person who invited them get 2 stamps each with you). Campaign stamps are not included in the stats above.",
    campaignTerms: "Purchase Terms § 5",
    bonusStamps30d: "Bonus stamps, 30 days",
    activeBonuses: "Active double stamps",
    newCustomers30d: "New customers via the wheel, 30 days",
    carriedOver30d: "Carried-over stamps, 30 days",
    bonusStampsTotal: (n: number) => `Total so far: ${n} bonus ${n === 1 ? "stamp" : "stamps"}.`,
    campaignNotes: (n: number | null) =>
      `Active = double stamps won for your store that haven't been used yet (valid on the day won plus 2 days). New customers = customers whose first stamp with you was a double stamp. Carried over = stamps beyond a full card at redemption, e.g. when a double stamp filled the card; they move to the customer's next card.${
        n === null
          ? ""
          : ` New customers via invite = customers who entered a friend's code and collected their first stamp with you (${n} in total).`
      }`,
    inviteNewCustomers30d: "New customers via invite · 30 days",
    chainTitle: (name: string) => `${name} – the whole chain`,
    chainHelp: "The figures below cover every location. Choose View to see a location exactly as it sees its own panel.",
    chainLoadErr: "Couldn't load the chain figures right now.",
    chainView: "View",
    chainBack: "Back to the whole chain",
    chainViewing: (name: string) => `You are viewing ${name} as the main account. Changes here apply to ${name}.`,
    chainViewExpired: "The view has expired – you are back on the whole chain.",
    chainCodes: (name: string) => `Codes from all locations of ${name} can be redeemed here.`,
    chainPart: (name: string) => `part of ${name}`,
    chainOwnCard: "Own card",
    chainInactive: "Inactive",
    chainStore: "Location",
    chainStamps7d: "Stamps 7 days",
    chainStamps30d: "Stamps 30 days",
    chainCustomers30d: "Customers 30 days",
    chainCustomersNote: "Counted once even if they have visited several locations.",
    chainRedeemed30d: "Redeemed 30 days",
    chain7d: "7 d",
    chain30d: "30 d",
    chainCustomersShort: "Customers 30 d",
    chainRedeemedShort: "Redeemed 30 d",
    chainLastStamp: "Last stamp",
    chainToday: "today",
    chainNotFound: "This location is no longer in the chain.",
    chainManagedHours: "Quiet hours and time between stamps are set per location – choose View on a location under Chain.",
    chainRewardManaged: (name: string) => `The reward applies at every location in ${name} and is changed by the main account.`,
    chainBirthdayManaged: (name: string) => `The birthday gift applies throughout ${name} and is changed by the main account.`,
    chainMinOrderManaged: (name: string) => `The minimum spend applies throughout ${name} and is changed by the main account.`,
    chainProfileManaged: "The reward and colour belong to the chain and are changed by the main account.",
    chainManagedError: "Managed by the main account.",
    campaignErr: "Couldn't load the campaign figures right now.",
    quietTitle: "Quiet hours",
    quietHelp: "Pick the days and times when you usually have few customers. During those times every tap gives 2 stamps instead of 1 — an easy way to bring customers in when it's quiet. Times are Swedish time.",
    quietActiveNow: "Quiet hour right now — every tap gives 2 stamps",
    quietNotNow: "No quiet hour right now",
    quietNone: "no quiet hours",
    quietPeriod: (n: number) => `Period ${n}`,
    quietFrom: "From",
    quietTo: "To",
    quietDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    quietAllDays: "every day",
    quietRemove: "Remove",
    quietAdd: "+ Add period",
    quietMax: "Up to 7 periods.",
    quietEmpty: "No quiet hours set — every tap gives 1 stamp.",
    quietSave: "Save quiet hours",
    quietSaved: "Saved. Applies from the next tap.",
    quietUnsaved: "Unsaved changes",
    quietInvalid: "Each period needs at least one day and a start time before the end time.",
    quietVisits30d: "Quiet-hour visits, 30 days",
    quietVisitsTotal: "Quiet-hour visits, total",
    quietNotes: "Each visit during a quiet hour gave the customer one extra stamp. Extra stamps are not included in the stats above. A double stamp from the daily wheel is not used during a quiet hour; it is kept for the customer's next visit, so one visit gives at most 2 stamps. The usual time between stamps still applies.",
    quietErr: "Couldn't load quiet hours right now.",
    recentTitle: "Recently redeemed",
    recentHelp: "Rewards redeemed in the last 24 hours. “Stamp” means the customer held their phone against your stamp – check here if you're unsure.",
    recentEmpty: "No rewards redeemed in the last 24 hours.",
    viaTap: "Stamp",
    viaCode: "Code",
    yesterday: "yesterday",
    minOrderTitle: "Minimum spend",
    minOrderHelp: "Set the smallest purchase that gives a stamp. Customers see the amount in the app, in Apple Wallet and Google Wallet and on tappass.se. The stamp also works for smaller purchases, so your staff decide when a customer may collect one.",
    minOrderErr: "Couldn't load the minimum spend right now.",
    minOrderLabel: "Amount in SEK",
    minOrderPlaceholder: "e.g. 120",
    minOrderHint: "0 or empty means no minimum. 10,000\u00a0SEK at most.",
    minOrderPreview: "What customers see",
    minOrderNone: "No minimum – customers see no text about it.",
    minOrderInvalid: "Enter a whole number 0–10,000 SEK.",
    minOrderSave: "Save minimum spend",
    minOrderSaveErr: "Couldn't save. Try again.",
    tiersTitle: "Rewards",
    tiersHelp: "Customers collect towards your main reward. You can also add up to three smaller rewards along the way – the customer then chooses: redeem a smaller reward now (the card restarts on the stamps beyond it) or keep collecting.",
    tiersValueHelp: "The value is shown to the customer in the app, e.g. “You've received 7 rewards – saved 245 kr”. Enter your regular price, or leave it empty.",
    mainReward: (n: number) => `Main reward · ${n} stamps`,
    mainRewardNote: "You change the reward text under Profile. The number of stamps is changed by TapPass – get in touch if you want to change it.",
    mainRewardValue: "Value (SEK)",
    tierStamps: "Stamps",
    tierStampOption: (n: number) => (n === 1 ? "1 stamp" : `${n} stamps`),
    tierText: "Reward",
    tierPlaceholder: "e.g. Any cookie",
    tierValue: "Value (SEK)",
    valuePlaceholder: "e.g. 39",
    rewardValueInvalid: "Enter a whole number between 1 and 10,000.",
    tiersEmpty: "No smaller rewards – customers collect towards the main reward.",
    tierAdd: "+ Add reward",
    tiersMax: "Up to 3 smaller rewards.",
    tiersSave: "Save rewards",
    tiersInvalid: "Each reward needs a text and its own number of stamps, fewer than the main reward.",
    tiersErr: "Couldn't load the rewards right now.",
    tiersRedeemed30d: "Redeemed in the last 30 days:",
    handOut: (r: string) => `Hand out: ${r}`,
    birthdayTitle: "Birthday gift",
    birthdayHelp: "Give customers with an account a gift on their birthday. It is valid for 7 days for customers who have collected a stamp from you in the last year, and is redeemed like any reward – with the stamp or the code. The stamp card is not affected.",
    birthdayErr: "Couldn't load the birthday gift right now.",
    birthdayOffer: "Offer a birthday gift",
    birthdayGift: "Gift",
    birthdayGiftPlaceholder: "A cookie on the house",
    birthdayValue: "Value in SEK (optional)",
    birthdaySave: "Save birthday gift",
    birthdayTextInvalid: "Use 2–60 characters.",
    birthdayValueInvalid: "Enter a whole number 1–10,000 SEK.",
    birthdaySaveErr: "Couldn't save. Try again.",
    birthdayRedeemed30d: "Redeemed 30 days",
    birthdayRedeemedTotal: "Redeemed total",
    birthdayUpcoming30d: "Birthdays next 30 days",
    birthdayExpired: "The birthday gift has expired.",
    guestsTitle: "Regulars",
    guestsHelp: "Customers get a level with you based on their visits in the last 12 months – one day with a stamp counts as one visit. Customers see their level in the app.",
    guestsErr: "Couldn't load regulars right now.",
    guestsNoVisits: "No visits recorded in the last 12 months yet.",
    guestsFromVisits: (n: number) => `from ${n} visit${n === 1 ? "" : "s"}`,
    guestsCustomers: (n: number) =>
      n === 1 ? "1 customer visited you in the last 12 months." : `${n} customers visited you in the last 12 months.`,
    levelGold: "Gold",
    levelSilver: "Silver",
    levelBronze: "Bronze",
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    weekdaysPlural: ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"],
    insightsTitle: "Insights",
    insightsHelp: "Last 90 days. One visit = one day with a stamp.",
    insightsErr: "Couldn't load insights right now.",
    insightReturning: "Returning customers",
    insightReturningCaption: (repeat, customers) => `${repeat} of ${customers} customers came more than once`,
    insightNoVisits: "No visits yet",
    insightGap: "Typical time between visits",
    insightDays: (n) => `${n} ${n === 1 ? "day" : "days"}`,
    insightNoGap: "Not enough data yet",
    insightVisits: "Visits",
    insightLast90: "last 90 days",
    heatmapTitle: "When do customers come?",
    heatmapCell: (day, hour, stamps) => `${day} ${hour}:00–${hour + 1}:00: ${stamps} stamps`,
    insightBusiest: (days, hour) => `Busiest: ${days} ${hour}:00–${hour + 1}:00`,
    tipsTitle: "Tips",
    tipsEmpty: "No tips right now – looking good.",
    tipLapsed: (count) => `${count} regulars haven't been back for a while. Give them a double stamp under Win back.`,
    tipUnclaimed: (count) => count === 1
      ? "1 customer has a full card but hasn't redeemed. Remind them at the counter."
      : `${count} customers have a full card but haven't redeemed. Remind them at the counter.`,
    tipReturnLow: (rate, hasTiers) => `Only ${Math.round(rate * 100)}% of customers came more than once in the last 90 days.${hasTiers
      ? " Try quiet hours to bring more people back."
      : " A small early reward (e.g. at 3 stamps) can bring more people back – add it under Rewards."}`,
    tipQuietDay: (days, share) => `${days} are your quietest day (${Math.round(share * 100)}% of visits). Try quiet hours then – double stamps bring more people in.`,
    tipNoValue: "Add your reward's value in SEK under Rewards so customers see what they've saved.",
    lapsedTitle: "Win back",
    lapsedHelp: "Regulars (at least 3 visits in a year) who haven't been back for longer than usual. Customers are anonymous – a double stamp shows on the card in their app next time they open it.",
    lapsedErr: "Couldn't load regulars right now.",
    lapsedEmpty: "No regulars have dropped off right now.",
    lapsedVisits: (n) => `${n} ${n === 1 ? "visit" : "visits"}`,
    lapsedDetail: (gapDays, daysSince, lastVisit, cardStamps, stampsNeeded) =>
      `Usually every ${gapDays} ${gapDays === 1 ? "day" : "days"} · last seen ${daysSince} days ago (${lastVisit}) · ${cardStamps}/${stampsNeeded} on the card`,
    winbackSentChip: (date) => `Double stamp sent ${date}`,
    winbackGive: (n) => `Give ${n} ${n === 1 ? "customer" : "customers"} a double stamp`,
    winbackAllSent: "Everyone listed already got a double stamp (max once per 60 days).",
    winbackConfirm: (n) => `Give ${n} ${n === 1 ? "customer" : "customers"} a double stamp valid for 14 days?`,
    winbackYes: "Yes, send",
    winbackCancel: "Cancel",
    winbackSuccess: (sent, date) => `Done! ${sent} customers got a double stamp valid until ${date}.`,
    winbackErr: "Couldn't send right now. Try again.",
    winbackSummary: (sent, returned) => `Last 60 days: ${sent} got a double stamp, ${returned} came back.`,
    reportTitle: "Monthly report",
    reportErr: "Couldn't load the monthly report right now.",
    reportMonth: "Month",
    reportInProgress: " (in progress)",
    reportNew: "new",
    reportChange: (current, previous, previousMonth) => {
      if (previous === 0) return current > 0 ? "new" : "";
      const pct = Math.round(((current - previous) / previous) * 100);
      return `${pct > 0 ? "+" : ""}${pct}% vs ${previousMonth}`;
    },
    reportVisits: "Visits",
    reportCustomers: "Customers",
    reportCustomerSplit: (newCustomers, returning) => `${newCustomers} new · ${returning} returning`,
    reportStamps: "Stamps",
    reportExtraStamps: (n) => `+ ${n} extra (double stamps and quiet hours)`,
    reportRewards: "Rewards redeemed",
    reportRewardValue: (value) => `worth ${value} SEK`,
    reportBusiestLabel: "Busiest",
    reportBusiest: (days, hour) => `${days} ${hour}:00–${hour + 1}:00`,
    reportEmpty: "No stamps this month.",
    reportPrint: "Print / save as PDF",
    profileTitle: "Profile",
    profileHelp: "This is what customers see in the app under Places. Name, city and number of stamps are changed by TapPass.",
    profileReadonly: (name, city, stamps) => `${name} · ${city} · ${stamps} stamps for the reward`,
    profileType: "Type of place",
    profileTypePlaceholder: "e.g. Café",
    profileArea: "Area",
    profileAreaPlaceholder: "e.g. Vasastan",
    profileReward: "Reward",
    profileRewardHelp: "Shown on the card, e.g. A free coffee",
    profileRewardShort: "Short reward text",
    profileRewardShortHelp: "Used in lists, e.g. Free coffee",
    profileColor: "Colour",
    profileColorHex: "Hex colour",
    profilePreview: "Preview in the app",
    profileLogo: "Logo",
    profileLogoUpload: "Upload logo",
    profileLogoRemove: "Remove logo",
    profileLogoUploading: "Uploading…",
    profileLogoTooLarge: "Choose an image under 5 MB.",
    profileLogoErr: "That image couldn't be used. Try a PNG or JPG.",
    profileAddress: "Address",
    profileAddressPlaceholder: "Gatan 1, 123 45 Staden",
    profileDescription: "Description",
    profileDescriptionHelp: "A short line about your place – shown on your page in the app.",
    profileWebsite: "Website",
    profileWebsitePlaceholder: "https://…",
    profileWebsiteInvalid: "Enter the full address, e.g. https://example.com",
    profileInstagram: "Instagram",
    profileInstagramPlaceholder: "@ertställe",
    profileInstagramInvalid: "Only letters, digits, dot and underscore.",
    profileHours: "Opening hours",
    profileHoursHelp: "Open past midnight? Add two rows, e.g. Fri 18–24 and Sat 00–02.",
    profileAddHours: "+ Add hours",
    profileHoursMax: "Up to 14 rows.",
    profileSave: "Save",
    profileCheckField: "Check this field.",
    profileErr: "Couldn't load the profile right now.",
  },
  notFound: {
    title: "Page not found",
    body: "The page you're looking for doesn't exist or has been moved.",
    goHome: "Go home",
  },
  errorPage: {
    title: "This page didn't load",
    body: "Something went wrong on our end. You can try refreshing or head back home.",
    retry: "Try again",
    goHome: "Go home",
  },
};

// ─────────────────────────── SWEDISH ───────────────────────────
export const SV: Dict = {
  meta: {
    title: "TapPass — Tap. Stämpla. Klart.",
    description: "Digitalt stämpelkort för caféer och butiker. Ingen kassakoppling, ingen app för butiken.",
    merchantTitle: "TapPass för butiker — Logga in",
    merchantDescription: "Butikspanelen för anslutna TapPass-butiker.",
    homeDescription:
      "Digitalt stämpelkort för caféer och butiker. Kunden tappar telefonen mot stämpeln och sparar kortet i Google Wallet, Apple Wallet eller TapPass-appen. Gratis prov i 30 dagar.",
  },
  common: {
    langLabel: "Språk",
    en: "Engelska",
    sv: "Svenska",
    home: "Hem",
  },
  nav: {
    home: "TapPass — hem",
    login: "Logga in",
    orderKit: "Prova gratis",
    links: [
      { href: "#how-it-works", label: "Så funkar det" },
      { href: "#for-merchants", label: "För butiker" },
      { href: "#for-you", label: "För dig" },
      { href: "#pricing", label: "Pris" },
      { href: "#faq", label: "Vanliga frågor" },
    ],
  },
  offer: {
    label: "Erbjudande",
    sr: "Restauranger, caféer och andra butiker som går med i TapPass senast den 31 januari 2027 får de två första månaderna gratis.",
    items: ["Få 2 månader gratis", "Är du restaurang, café eller annan butik?", "Gå med senast 31 januari", "Ingen bindningstid"],
    loud: 0,
    ends: "Slutar om",
    timer: "Tid kvar av erbjudandet",
    days: "dagar",
    day: "dag",
    hours: "timmar",
    minutes: "minuter",
    cta: "Gå med nu",
    pause: "Pausa den rullande texten",
    play: "Starta den rullande texten",
    heroTag: "✓ 2 månader gratis",
    pilotSub: "De 2 första månaderna, om du går med senast 31 januari",
    footnote:
      "Går du med senast 31 januari 2027 är de två första månaderna gratis, i stället för 30 dagar. Startavgift 200 kr (engångsavgift, inkl. moms) per ställe – för kedjor en startavgift för hela kedjan. Den täcker administration, uppsättning av butikspanelen, stämpel och ett uppstartsmöte på cirka 15 minuter, och faktureras på första fakturan efter de två gratis månaderna. Ingen bindningstid. Butik motsvarar 367 kr/mån exkl. moms.",
    ctaEyebrow: "Erbjudande till och med 31 januari",
    ctaTitle: ["Gå med nu.", "Få 2 månader gratis."] as const,
    ctaBody:
      "Beställ senast 31 januari, så är de två första månaderna gratis. Inga kortuppgifter. Ingen bindningstid. Fortsätter du faktureras en startavgift på 200 kr inkl. moms per ställe (en för hela kedjan) på första fakturan efter de gratis månaderna.",
  },
  hero: {
    eyebrow: "Digitalt stämpelkort för caféer och butiker",
    title: ["Tap", " Stämpla", " Klart"] as const,
    subtitle:
      "Kunden tappar telefonen mot stämpeln vid kassan och får sitt stämpelkort i Google Wallet, Apple Wallet eller TapPass-appen. Du följer allt i webbpanelen — ingen koppling till kassasystemet.",
    cta: "Prova gratis",
    seeHow: "Se hur det funkar",
    tags: ["✓ 30 dagars gratis pilot", "✓ Ingen bindningstid", "✓ Data lagras i EU"],
    chipTap: "Tappa mot stämpeln",
    chipPlus: "+1 stämpel",
    chipUpdated: "Stämpelkort uppdaterat",
  },
  wallets: {
    eyebrow: "Kunden väljer själv",
    title: "Ingen app krävs. Men den finns.",
    body: "Kunden tappar telefonen mot stämpeln och sparar stämpelkortet i Google Wallet eller Apple Wallet. Kortet uppdateras av sig självt vid varje stämpel. Den som vill ha mer hämtar TapPass-appen och tar med sig stämplarna dit.",
    listLabel: "Stämpelkortet i Google Wallet, Apple Wallet och TapPass-appen",
    items: [
      {
        name: "Google Wallet",
        tag: "För Android",
        body: "Ett tryck sparar kortet. Det uppdateras av sig självt vid varje stämpel.",
        alt: "Brasserie Jernets stämpelkort i Google Wallet med 1 av 9 stämplar",
      },
      {
        name: "Apple Wallet",
        tag: "För iPhone",
        body: "Samma kort på iPhone, med en avisering när belöningen är klar.",
        alt: "Illustration av Brasserie Jernets stämpelkort i Apple Wallet med 1 av 9 stämplar",
        note: "Illustration",
      },
      {
        name: "TapPass-appen",
        tag: "För den som vill ha mer",
        body: "Alla kort på ett ställe, gästnivåer, Dagens hjul och hur mycket du har sparat.",
        alt: "TapPass-appen: Dina kort med stämpelkort, sparade kronor och nivåer",
      },
    ],
  },
  socialProof: {
    caption: "Butiker som redan slutat med papperstämpelkort",
    cafes: ["Miyabi", "Brasserie Jernet"],
  },
  problem: {
    eyebrow: "Problemet",
    title: "Papper\u00ADstämpel\u00ADkort är trasiga.",
    quote: "\u201DEtt stämpelkort som faktiskt funkar — för dig och dina kunder.\u201D",
    items: [
      {
        title: "Kunder tappar bort dem.",
        body:
          "Hittas tre månader senare i en jackficka, kaffefläckigt. Eller så syns de aldrig igen.",
      },
      {
        title: "Stämpeln tar slut. Bläcket smetar. Det tar 30 sekunder i rusningen.",
        body:
          "Och varje sekund vid kassan under lunchrushen är en sekund för mycket.",
      },
      {
        title: "Och du vet ingenting om vem som faktiskt kommer tillbaka.",
        body:
          "Hur många stamgäster har du? Vem har inte varit inne på en månad? Du gissar.",
      },
    ],
  },
  how: {
    eyebrow: "Så funkar det",
    title: "Tre steg. En tap. Klart.",
    steps: [
      {
        n: "01",
        title: "Du får din TapPass-stämpel",
        body:
          "Placera den vid kassan. Ingen kassaintegration. Inga kablar. Den bara står där.",
      },
      {
        n: "02",
        title: "Kunden tappar telefonen mot stämpeln",
        body:
          "Rätt stämpel läggs till på en sekund. Utan appen öppnas kortet i webbläsaren, och kunden sparar det i Google Wallet eller Apple Wallet. Med TapPass-appen hamnar stämpeln där.",
      },
      {
        n: "03",
        title: "Belöningen löses in när kortet är fullt",
        body:
          "Personalen håller butikens stämpel mot kundens telefon, och belöningen är inlöst. En sexsiffrig kod finns som reserv. Inga papperskort att tappa bort.",
      },
    ],
  },
  product: {
    eyebrow: "Produkten",
    title: "Tre delar. En upplevelse.",
    tabs: [
      { id: "stamp", label: "TapPass-stämpel" },
      { id: "app", label: "Kundapp" },
      { id: "panel", label: "Butikspanel" },
    ],
    stamp: {
      title: "En stämpel. Inget mer.",
      items: [
        "NFC-chip inbyggt i stämpeln — tap, klart.",
        "Kompakt och robust, i TapPass limegrönt. TapPass-loggan är graverad i ytan.",
        "Inga batterier. Ingen ström. Ingen wifi-anslutning.",
        "All statistik når dig via vår webbpanel.",
      ],
    },
    app: {
      title: "Dina stämpelkort, i telefonen.",
      items: [
        "Tappa telefonen mot stämpeln, så hamnar stämpeln på ditt kort.",
        "Flera belöningar per ställe – spara belöningen och lös in den när du vill.",
        "Gästnivåer Brons, Silver och Guld per ställe.",
        "Dagens hjul: chans till en gratis dubbelstämpel.",
        "Räknaren \u201DSparat\u201D visar hur många kronor du har sparat.",
        "Ställen med öppettider, belöningar och länk till kartan.",
        "Ett gemensamt kort för kedjor. Gratis app för iPhone och Android.",
      ],
    },
    panel: {
      title: "Allt butiken behöver, i webbläsaren.",
      items: [
        "Statistik i realtid per dag, vecka och månad",
        "Lös in med stämpeln och se \u201DSenast inlösta\u201D",
        "Lugna timmar: dubbla stämplar på lugna tider som du väljer",
        "Gästnivåer för dina stamgäster",
        "Insikter och \u201DVinn tillbaka\u201D: ge stamgäster som slutat komma en dubbelstämpel",
        "Månadsrapport som du kan skriva ut som PDF",
        "Ändra din profil själv: logga, öppettider, beskrivning",
        "För kedjor: ett huvudkonto med översikt över alla ställen",
      ],
    },
    stampCaption: "Illustration",
    stampAlt: "Illustration av den limegröna TapPass-stämpeln med mörk ring och topp",
    appShots: [
      { label: "Dina kort", alt: "TapPass-appen: Dina kort med stämpelkort, sparade kronor och nivåer" },
      { label: "Stämpeln", alt: "TapPass-appen direkt efter en tappning: dubbelstämpel hos Café Blåklint" },
      { label: "Dagens hjul", alt: "TapPass-appen: Dagens hjul" },
      { label: "Ställen", alt: "TapPass-appen: lista över ställen" },
    ],
    panelShots: [
      { label: "Inlösen", alt: "TapPass butikspanel: inlösenkortet och listan Senast inlösta" },
      { label: "Stamgäster", alt: "TapPass butikspanel: stamgäster på nivå Guld, Silver och Brons" },
      { label: "Insikter", alt: "TapPass butikspanel: Insikter, Vinn tillbaka och Månadsrapport" },
    ],
    stampCard: "Stämpelkort",
    cards: [
      { n: "Café 1", f: 7 },
      { n: "Restaurang 1", f: 4 },
      { n: "Frisör 1", f: 9 },
    ],
  },
  pricing: {
    eyebrow: "Pris",
    title: "En enkel prislapp. Inga överraskningar.",
    popular: "Populär",
    vat: "inkl. moms",
    volumeTitle: "Pris per ställe",
    footnote:
      "Startavgift 200 kr (engångsavgift, inkl. moms) per ställe – för kedjor en startavgift för hela kedjan. Den täcker administration, uppsättning av butikspanelen, stämpel och ett uppstartsmöte på cirka 15 minuter, och faktureras på första fakturan efter den kostnadsfria provperioden på 30 dagar. Ingen bindningstid. Butik motsvarar 367 kr/mån exkl. moms.",
    tiers: [
      {
        name: "Pilot",
        price: "0 kr",
        sub: "30 dagars gratis pilot",
        features: ["1 stämpel", "Full appåtkomst", "Statistik", "Inga kortuppgifter"],
        cta: "Prova gratis",
        featured: false,
      },
      {
        name: "Butik",
        price: "459 kr/mån",
        sub: "Per ställe",
        features: [
          "1 stämpel",
          "Obegränsat med tap",
          "Kampanjer med dubbelstämplar",
          "Stamgäster och insikter",
          "Svensk support",
        ],
        cta: "Kom igång",
        featured: true,
      },
      {
        name: "Kedja",
        price: "från 319 kr/mån",
        sub: "Från 2 ställen under samma namn eller koncern, ett gemensamt stämpelkort",
        features: [
          "Alla Butik-funktioner",
          "Huvudkonto med översikt över alla ställen",
          "Ett stämpelkort för alla ställen",
          "Dedikerad kontakt",
        ],
        volume: [
          { range: "2–4 ställen", price: "399 kr/mån per ställe" },
          { range: "5–9 ställen", price: "359 kr/mån per ställe" },
          { range: "10+ ställen", price: "319 kr/mån per ställe" },
        ],
        cta: "Kontakta oss",
        featured: false,
      },
    ],
  },
  compare: {
    eyebrow: "Jämför",
    title: "TapPass vs. papperskortet.",
    feature: "Funktion",
    paper: "Papperskort",
    tappass: "TapPass",
    yes: "ja",
    no: "nej",
    rows: [
      { feature: "Kunden tappar bort kortet", paper: "yes", tappass: "no" },
      { feature: "Du ser vem som kommer tillbaka", paper: "no", tappass: "yes" },
      { feature: "Kassa\u00adintegration krävs", paper: "no", tappass: "no" },
      { feature: "Tid per stämpel", paper: "20–30 s", tappass: "1 s" },
      { feature: "Funkar utan ström", paper: "yes", tappass: "yes" },
    ],
  },
  faq: {
    eyebrow: "Vanliga frågor",
    title: "Vanliga frågor.",
    items: [
      {
        q: "Funkar det med iPhone?",
        a: "Ja. Kunden håller den upplåsta iPhonens överkant mot stämpeln och trycker på länken som visas. Kortet sparas i Apple Wallet, och ingen app behövs. På iPhone X och äldre krävs TapPass-appen: där trycker kunden på Skanna stämpel.",
      },
      {
        q: "Vad händer om kunden inte har appen?",
        a: "Det behövs ingen app. Telefonen öppnar stämpelkortet i webbläsaren, och ett tryck sparar det i Google Wallet eller Apple Wallet. Hämtar kunden appen senare går det att flytta stämplarna dit. Ingen registrering, ingen mejl.",
      },
      {
        q: "Hur skyddar ni mot fusk?",
        a: "En stämpel registreras när telefonen läser butikens NFC-stämpel – det finns ingen QR-kod att fotografera. Du bestämmer själv hur länge en kund måste vänta innan nästa stämpel, och alla stämplar och inlösen syns direkt i panelen. Utan appen får en kund högst en stämpel per dag hos dig.",
      },
      {
        q: "Hur lång tid tar det att komma igång?",
        a: "Stämpeln kommer på posten inom 2–4 arbetsdagar. Vi lägger upp butiken med namn och antal stämplar per kort. Sedan loggar du in i panelen och fyller i belöning, logga och öppettider. Cirka tio minuter totalt.",
      },
      {
        q: "Vad kostar stämpeln om den går sönder?",
        a: "Den första stämpeln ingår i startavgiften. En ersättningsstämpel kostar 249 kr inkl. moms.",
      },
      {
        q: "Kan jag ha flera stämplar i samma butik?",
        a: "Ja. Vissa ställen vill ha en vid kassan och en vid en annan disk. Alla stämplar i samma butik fyller samma stämpelkort.",
      },
      {
        q: "Hur funkar det med flera platser?",
        a: "På Kedja-planen (från 2 ställen) får du ett huvudkonto med översikt över alla ställen i vår webbpanel. Kunder ser samma stämpelkort i alla dina platser, eller separata per plats — du väljer.",
      },
      {
        q: "Är det GDPR-säkert?",
        a: "Ja. Kundernas data lagras i Stockholm. Vi samlar bara in det som behövs för stämpling — inget namn eller mejl krävs. Vill en kund få sin data raderad ordnar vi det.",
      },
      {
        q: "Vad händer om jag vill säga upp?",
        a: "Ingen bindningstid. Säg upp när som helst, månad för månad. Stämpeln är vår och lämnas tillbaka inom 30 dagar. Lämnas den inte tillbaka debiteras 249 kr inkl. moms.",
      },
      {
        q: "Kan jag ha min egen logga på stämpeln?",
        a: "Nej. Stämpeln har bara TapPass-loggan. Din butiks namn och logga visas i stället på kundens stämpelkort.",
      },
    ],
  },
  customers: {
    eyebrow: "För dig",
    title: "Är du kund — inte butik?",
    body:
      "Tappa telefonen mot stämpeln vid kassan i en ansluten butik, så får du ett stämpelkort. Spara det i Google Wallet eller Apple Wallet, eller samla i den kostnadsfria TapPass-appen. Inget konto behövs – dina stämplar är kopplade till din telefon.",
    android: "Ladda ner för Android",
    ios: "Ladda ner för iPhone",
    alts: {
      home: "TapPass-appen: Dina kort",
      celebrate: "TapPass-appen: Kortet är fullt!",
      stamp: "Illustration av TapPass-stämpeln",
    },
    whatHappens: {
      eyebrow: "Så går det till",
      title: "Tre steg, från tappning till belöning.",
      steps: [
        {
          n: "01",
          title: "Tappa telefonen mot stämpeln",
          body: "Håll telefonen mot TapPass-stämpeln vid kassan. Utan appen öppnas ditt stämpelkort i webbläsaren, och du kan spara det i Google Wallet eller Apple Wallet. I appen på iPhone kan du också trycka på Skanna stämpel.",
        },
        {
          n: "02",
          title: "Samla stämplar",
          body: "Varje stämpel tar dig närmare en belöning. I appen kan du också klättra i nivåerna Brons, Silver och Guld och snurra Dagens hjul för chansen till en dubbelstämpel.",
        },
        {
          n: "03",
          title: "Lös in",
          body: "Lös in belöningen med butikens stämpel mot din telefon. Den sexsiffriga koden finns som reserv.",
        },
      ],
    },
  },
  cta: {
    title: ["Starta din gratis provperiod idag.", "Stämpla din första kund imorgon."],
    body: "30 dagars gratis provperiod. Inga kortuppgifter. Ingen bindningstid. Fortsätter du faktureras en startavgift på 200 kr inkl. moms per ställe (en för hela kedjan) på första fakturan efter provperioden.",
    email: "du@mejl.se",
    submit: "Beställ →",
    thanks: "Tack! ✓",
    call: "Föredrar du att prata med en människa? Ring 073-536 28 68 eller mejla",
    trialEyebrow: "30 dagars gratis provperiod",
    fields: {
      name: "Ditt namn",
      cafe: "Café / butiksnamn",
      address: "Leveransadress",
      contactMethod: "Föredragen kontaktväg",
      contactEmail: "Mejl",
      contactPhone: "Telefon",
      contactValueEmail: "du@mejl.se",
      contactValuePhone: "+46 70 123 45 67",
    },
    fine: "Genom att skicka in godkänner du att vi kontaktar dig om din provperiod. Inget kort krävs, säg upp när som helst.",
  },
  footer: {
    tagline: "Digitalt stämpelkort för caféer och butiker. Ingen kassakoppling, ingen app för butiken.",
    legal: "© 2026 Folde.AI AB · Org.nr 559573-1372 · tappass.se · Gjord i Sverige 🇸🇪",
    merchantLink: "Är du en ansluten butik? Logga in →",
    city: "Stockholm",
    columns: [
      { title: "Produkt", links: ["Så funkar det", "Stämpeln", "Appen", "Butikspanel", "Pris"] },
      { title: "Företag", links: ["Om oss", "Kontakt"] },
      { title: "Juridik", links: ["Integritetspolicy", "Användarvillkor", "Köpvillkor"] },
    ],
  },
  merchantDemo: {
    eyebrow: "Inlösen vid kassan",
    title: "Inlöst på ungefär tre sekunder.",
    body:
      "Kunden trycker på Lös in i appen. Personalen håller butikens egen TapPass-stämpel mot kundens telefon – klart. Den sexsiffriga koden i panelen är bara en reserv.",
    bullets: [
      "\u201DSenast inlösta\u201D i panelen visar alla inlösen de senaste 24 timmarna, med Stämpeln eller Kod och klockslag, så att personalen ser att det är på riktigt",
      "Har butiken angett ett värde ser kunden till exempel \u201DSparat 55 kr\u201D",
      "Ingen extra hårdvara – stämpeln vid kassan gör jobbet",
    ],
    alts: {
      redeem: "TapPass-appen: Håll telefonen mot stämpeln",
      redeemed: "TapPass-appen: Inlöst! Inlöst med stämpeln, sparat 55 kr",
      stamp: "TapPass-stämpeln",
      panel: "TapPass butikspanel: listan Senast inlösta med en ny inlösen",
    },
    panelCaption: "Butikspanel",
  },
  merchantPage: {
    title: "TapPass för butiker — Logga in",
    description: "Butikspanelen för anslutna TapPass-butiker.",
    eyebrow: "TAPPASS FÖR BUTIKER",
    signIn: "Logga in",
    signInHelp: "Använd ert inloggningsnamn och PIN.",
    store: "Butik",
    pin: "PIN",
    signingIn: "Loggar in…",
    tryAgainIn: (s: number) => `Försök igen om ${s} s`,
    wrongPin: "Fel PIN",
    signInFailed: "Inloggning misslyckades",
    needHelp: "Behöver du hjälp? Kontakta TapPass support.",
    logOut: "Logga ut",
    connectionLost: "Anslutning bruten — försöker igen…",
    redeemEyebrow: "LÖS IN EN KUND",
    enterCode: "Ange belöningskod",
    enterCodeHelp: "Oftast löser kunden in genom att hålla telefonen mot er TapPass-stämpel. Går det inte? Be kunden trycka ”Visa sifferkod” och skriv in koden här.",
    redeeming: "Löser in…",
    confirm: "Bekräfta inlösen",
    codeWrongCafe: "Den här koden tillhör en annan butik",
    noMatch: "Ingen sparad belöning matchar den här koden",
    genericErr: "Något gick fel",
    todaysStats: "Dagens statistik",
    refresh: "UPPDATERA",
    today: "Idag",
    thisWeek: "Denna vecka",
    thisMonth: "Denna månad",
    pendingStat: "Väntande",
    stampsPerDay: "Stämplar per dag",
    last: "senaste",
    noStamps: "Inga stämplar än.",
    pending: "Väntande belöningar",
    noSaved: "Inga sparade belöningar just nu.",
    redeemBtn: "Lös in",
    forMerchants: "TapPass för butiker",
    redeemed: "Inlöst!",
    rewardRegistered: "Belöningen är registrerad",
    justNow: "just nu",
    minAgo: (m: number) => `${m} min sedan`,
    hourAgo: (h: number) => `${h} ${h === 1 ? "timme" : "timmar"} sedan`,
    dayAgo: (d: number) => `${d} ${d === 1 ? "dag" : "dagar"} sedan`,
    loginName: "Inloggningsnamn", wrongLogin: "Fel inloggningsnamn eller PIN.",
    locked: (n: number) => `För många felaktiga försök. Försök igen om ${n} min.`,
    signedOut: "Du har loggats ut. Logga in igen.",
    settings: "Inställningar", cooldownTitle: "Väntetid mellan stämplar",
    cooldownHelp: "Hur länge en kund måste vänta innan nästa stämpel hos er. Minst 10 sekunder, högst 24 timmar.",
    hours: "Timmar", minutes: "Minuter", seconds: "Sekunder", current: "Nu", save: "Spara", saving: "Sparar…", saved: "Sparat",
    cooldownInvalid: "Välj mellan 10 sekunder och 24 timmar.",
    loginTitle: "Inloggningsnamn", newLogin: "Nytt inloggningsnamn", currentPin: "Nuvarande PIN",
    loginHint: "3–32 tecken: a–z, 0–9, punkt, bindestreck eller understreck. Namnet som kunderna ser ändras inte.",
    changeName: "Byt namn", loginTaken: "Namnet är upptaget.", badPin: "Fel PIN.",
    loginSaved: "Sparat. Logga in med det nya namnet nästa gång.",
    pinTitle: "PIN-kod", newPin: "Ny PIN", repeatPin: "Upprepa ny PIN", changePin: "Byt PIN",
    pinMismatch: "PIN-koderna matchar inte.", pinSixDigits: "Nya PIN-koden måste vara exakt 6 siffror.",
    weakPin: "Välj en svårare PIN – inte 111111, 123456 eller liknande.",
    pinChanged: "PIN bytt. Andra enheter har loggats ut.",
    campaignTitle: "Kampanjstämplar",
    campaignHelp: "Stämplar som TapPass delar ut i kundappen: dubbelstämplar från Dagens hjul (när en kund vinner och väljer er butik räknas kundens nästa stämpel hos er som två) och Bjud in en vän (när en ny kund som bjudits in stämplar hos er första gången får både den nya kunden och den som bjöd in 2 stämplar var hos er). Kampanjstämplarna ingår inte i statistiken ovan.",
    campaignTerms: "Köpvillkor § 5",
    bonusStamps30d: "Bonusstämplar, 30 dagar",
    activeBonuses: "Aktiva dubbelstämplar",
    newCustomers30d: "Nya kunder via hjulet, 30 dagar",
    carriedOver30d: "Överförda stämplar, 30 dagar",
    bonusStampsTotal: (n: number) => `Totalt hittills: ${n} ${n === 1 ? "bonusstämpel" : "bonusstämplar"}.`,
    campaignNotes: (n: number | null) =>
      `Aktiva = vunna dubbelstämplar hos er som inte har använts än (gäller vinstdagen plus 2 dagar). Nya kunder = kunder vars första stämpel hos er var en dubbelstämpel. Överförda = stämplar utöver ett fullt kort vid inlösen, t.ex. när en dubbelstämpel fyllde kortet; de följer med till kundens nästa kort.${
        n === null ? "" : ` Nya kunder via inbjudan = kunder som angett en väns kod och stämplade hos er först (totalt ${n}).`
      }`,
    inviteNewCustomers30d: "Nya kunder via inbjudan · 30 dagar",
    chainTitle: (name: string) => `${name} – hela kedjan`,
    chainHelp: "Siffrorna nedan gäller alla ställen. Välj Visa för att se ett ställe precis som det ser sin panel.",
    chainLoadErr: "Kunde inte hämta kedjans siffror just nu.",
    chainView: "Visa",
    chainBack: "Tillbaka till hela kedjan",
    chainViewing: (name: string) => `Du tittar på ${name} som huvudkontot. Det du ändrar här gäller ${name}.`,
    chainViewExpired: "Visningen har gått ut – du är tillbaka på hela kedjan.",
    chainCodes: (name: string) => `Koder från alla ställen i ${name} går att lösa in här.`,
    chainPart: (name: string) => `del av ${name}`,
    chainOwnCard: "Eget kort",
    chainInactive: "Inaktivt",
    chainStore: "Ställe",
    chainStamps7d: "Stämplar 7 dagar",
    chainStamps30d: "Stämplar 30 dagar",
    chainCustomers30d: "Kunder 30 dagar",
    chainCustomersNote: "Räknas en gång även om de besökt flera ställen.",
    chainRedeemed30d: "Inlösta 30 dagar",
    chain7d: "7 d",
    chain30d: "30 d",
    chainCustomersShort: "Kunder 30 d",
    chainRedeemedShort: "Inlösta 30 d",
    chainLastStamp: "Senaste stämpel",
    chainToday: "i dag",
    chainNotFound: "Stället finns inte längre i kedjan.",
    chainManagedHours: "Lugna timmar och väntetid ställs in per ställe – tryck Visa på ett ställe under Kedjan.",
    chainRewardManaged: (name: string) => `Belöningen gäller på alla ställen i ${name} och ändras av huvudkontot.`,
    chainBirthdayManaged: (name: string) => `Födelsedagspresenten gäller i hela ${name} och ändras av huvudkontot.`,
    chainMinOrderManaged: (name: string) => `Minsta ordervärde gäller i hela ${name} och ändras av huvudkontot.`,
    chainProfileManaged: "Belöning och färg är kedjans och ändras av huvudkontot.",
    chainManagedError: "Ändras av huvudkontot.",
    campaignErr: "Kunde inte hämta kampanjsiffrorna just nu.",
    quietTitle: "Lugna timmar",
    quietHelp: "Välj dagar och tider då ni brukar ha få kunder. Under de tiderna ger varje stämpling 2 stämplar i stället för 1 – ett enkelt sätt att locka kunder till lugna timmar. Tiderna gäller svensk tid.",
    quietActiveNow: "Lugn timme just nu – varje stämpling ger 2 stämplar",
    quietNotNow: "Ingen lugn timme just nu",
    quietNone: "inga lugna timmar",
    quietPeriod: (n: number) => `Period ${n}`,
    quietFrom: "Från",
    quietTo: "Till",
    quietDays: ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"],
    quietAllDays: "alla dagar",
    quietRemove: "Ta bort",
    quietAdd: "+ Lägg till period",
    quietMax: "Högst 7 perioder.",
    quietEmpty: "Inga lugna timmar valda – alla stämplingar ger 1 stämpel.",
    quietSave: "Spara lugna timmar",
    quietSaved: "Sparat. Gäller från nästa stämpling.",
    quietUnsaved: "Osparade ändringar",
    quietInvalid: "Varje period behöver minst en dag och en starttid före sluttiden.",
    quietVisits30d: "Besök under lugna timmar, 30 dagar",
    quietVisitsTotal: "Besök under lugna timmar, totalt",
    quietNotes: "Varje besök under en lugn timme gav kunden en extra stämpel. Extrastämplarna ingår inte i statistiken ovan. En dubbelstämpel från Dagens hjul används inte under en lugn timme utan sparas till kundens nästa besök, så ett besök ger högst 2 stämplar. Väntetiden mellan stämplar gäller som vanligt.",
    quietErr: "Kunde inte hämta lugna timmar just nu.",
    recentTitle: "Senast inlösta",
    recentHelp: "Belöningar som lösts in det senaste dygnet. ”Stämpeln” betyder att kunden höll telefonen mot er stämpel – kontrollera här om du är osäker.",
    recentEmpty: "Inga inlösta belöningar det senaste dygnet.",
    viaTap: "Stämpeln",
    viaCode: "Kod",
    yesterday: "igår",
    minOrderTitle: "Minsta ordervärde",
    minOrderHelp: "Ange det minsta köpet som ger en stämpel. Kunden ser beloppet i appen, i Apple Wallet och Google Wallet och på tappass.se. Stämpeln fungerar även vid mindre köp, så det är ni i kassan som avgör när kunden får stämpla.",
    minOrderErr: "Kunde inte hämta minsta ordervärdet just nu.",
    minOrderLabel: "Belopp i kronor",
    minOrderPlaceholder: "t.ex. 120",
    minOrderHint: "0 eller tomt betyder ingen gräns. Högst 10\u00a0000\u00a0kr.",
    minOrderPreview: "Så ser kunden det",
    minOrderNone: "Ingen gräns – kunden ser ingen text om belopp.",
    minOrderInvalid: "Ange ett heltal 0–10\u00a0000\u00a0kr.",
    minOrderSave: "Spara minsta ordervärde",
    minOrderSaveErr: "Kunde inte spara. Försök igen.",
    tiersTitle: "Belöningar",
    tiersHelp: "Kunden samlar till er huvudbelöning. Ni kan också lägga till upp till tre mindre belöningar på vägen – då väljer kunden själv: lös in en mindre belöning nu (kortet börjar om på stämplarna utöver den) eller samla vidare.",
    tiersValueHelp: "Värdet visas för kunden i appen, t.ex. ”Du har fått 7 belöningar – sparat 245 kr”. Ange ert vanliga pris, eller lämna tomt.",
    mainReward: (n: number) => `Huvudbelöning · ${n} stämplar`,
    mainRewardNote: "Belöningens text ändrar ni under Profil. Antalet stämplar ändras av TapPass – hör av er om ni vill byta.",
    mainRewardValue: "Värde i kronor",
    tierStamps: "Antal stämplar",
    tierStampOption: (n: number) => (n === 1 ? "1 stämpel" : `${n} stämplar`),
    tierText: "Belöning",
    tierPlaceholder: "t.ex. Valfri kaka",
    tierValue: "Värde (kr)",
    valuePlaceholder: "t.ex. 39",
    rewardValueInvalid: "Ange ett heltal mellan 1 och 10 000.",
    tiersEmpty: "Inga mindre belöningar – kunden samlar till huvudbelöningen.",
    tierAdd: "+ Lägg till belöning",
    tiersMax: "Högst 3 mindre belöningar.",
    tiersSave: "Spara belöningar",
    tiersInvalid: "Varje belöning behöver en text och ett eget antal stämplar, färre än huvudbelöningen.",
    tiersErr: "Kunde inte hämta belöningarna just nu.",
    tiersRedeemed30d: "Inlösta senaste 30 dagarna:",
    handOut: (r: string) => `Lämna ut: ${r}`,
    birthdayTitle: "Födelsedagspresent",
    birthdayHelp: "Ge kunder med konto en present på födelsedagen. Den gäller i 7 dagar för kunder som stämplat hos er senaste året och löses in som en vanlig belöning – med stämpeln eller koden. Stämpelkortet påverkas inte.",
    birthdayErr: "Kunde inte hämta födelsedagspresenten just nu.",
    birthdayOffer: "Erbjud födelsedagspresent",
    birthdayGift: "Present",
    birthdayGiftPlaceholder: "En kaka på huset",
    birthdayValue: "Värde i kronor (valfritt)",
    birthdaySave: "Spara födelsedagspresent",
    birthdayTextInvalid: "Skriv 2–60 tecken.",
    birthdayValueInvalid: "Ange ett heltal 1–10 000 kr.",
    birthdaySaveErr: "Kunde inte spara. Försök igen.",
    birthdayRedeemed30d: "Inlösta 30 dagar",
    birthdayRedeemedTotal: "Inlösta totalt",
    birthdayUpcoming30d: "Fyller år kommande 30 dagar",
    birthdayExpired: "Födelsedagspresenten har gått ut.",
    guestsTitle: "Stamgäster",
    guestsHelp: "Kunderna får en nivå hos er utifrån sina besök senaste 12 månaderna – en dag med stämpel räknas som ett besök. Nivån syns för kunden i appen.",
    guestsErr: "Kunde inte hämta stamgästerna just nu.",
    guestsNoVisits: "Inga besök registrerade senaste 12 månaderna än.",
    guestsFromVisits: (n: number) => `från ${n} besök`,
    guestsCustomers: (n: number) =>
      n === 1 ? "1 kund har besökt er senaste 12 månaderna." : `${n} kunder har besökt er senaste 12 månaderna.`,
    levelGold: "Guld",
    levelSilver: "Silver",
    levelBronze: "Brons",
    weekdays: ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"],
    weekdaysPlural: ["måndagar", "tisdagar", "onsdagar", "torsdagar", "fredagar", "lördagar", "söndagar"],
    insightsTitle: "Insikter",
    insightsHelp: "Senaste 90 dagarna. Ett besök = en dag med stämpel.",
    insightsErr: "Kunde inte hämta insikterna just nu.",
    insightReturning: "Återkommande kunder",
    insightReturningCaption: (repeat, customers) => `${repeat} av ${customers} kunder kom mer än en gång`,
    insightNoVisits: "Inga besök än",
    insightGap: "Typisk tid mellan besök",
    insightDays: (n) => `${n} ${n === 1 ? "dag" : "dagar"}`,
    insightNoGap: "För lite data än",
    insightVisits: "Besök",
    insightLast90: "senaste 90 dagarna",
    heatmapTitle: "När kommer kunderna?",
    heatmapCell: (day, hour, stamps) => `${day} kl. ${hour}–${hour + 1}: ${stamps} stämplingar`,
    insightBusiest: (days, hour) => `Mest besök: ${days} kl. ${hour}–${hour + 1}`,
    tipsTitle: "Tips",
    tipsEmpty: "Inga tips just nu – det ser bra ut.",
    tipLapsed: (count) => `${count} stamgäster har inte kommit på ett tag. Ge dem en dubbelstämpel under Vinn tillbaka.`,
    tipUnclaimed: (count) => count === 1
      ? "1 kund har fullt kort men har inte löst in. Påminn i kassan."
      : `${count} kunder har fullt kort men har inte löst in. Påminn dem i kassan.`,
    tipReturnLow: (rate, hasTiers) => `Bara ${Math.round(rate * 100)} % av kunderna har kommit mer än en gång senaste 90 dagarna.${hasTiers
      ? " Prova lugna timmar för att få fler att komma tillbaka."
      : " En mindre belöning tidigt (t.ex. vid 3 stämplar) kan få fler att komma tillbaka – lägg till den under Belöningar."}`,
    tipQuietDay: (days, share) => `${days} är er lugnaste dag (${Math.round(share * 100)} % av besöken). Prova lugna timmar då – dubbla stämplar lockar fler.`,
    tipNoValue: "Ange belöningens värde i kronor under Belöningar, så ser kunderna vad de har sparat.",
    lapsedTitle: "Vinn tillbaka",
    lapsedHelp: "Stamgäster (minst 3 besök på ett år) som inte kommit på längre tid än de brukar. Kunderna är anonyma – en dubbelstämpel syns på kortet i deras app nästa gång de öppnar den.",
    lapsedErr: "Kunde inte hämta stamgästerna just nu.",
    lapsedEmpty: "Ingen stamgäst har slutat komma just nu.",
    lapsedVisits: (n) => `${n} besök`,
    lapsedDetail: (gapDays, daysSince, lastVisit, cardStamps, stampsNeeded) => {
      const usual = gapDays === 1 ? "var dag" : gapDays === 2 ? "varannan dag" : `var ${gapDays}:e dag`;
      return `Brukar komma ${usual} · senast för ${daysSince} dagar sedan (${lastVisit}) · ${cardStamps}/${stampsNeeded} på kortet`;
    },
    winbackSentChip: (date) => `Dubbelstämpel skickad ${date}`,
    winbackGive: (n) => `Ge ${n} ${n === 1 ? "kund" : "kunder"} en dubbelstämpel`,
    winbackAllSent: "Alla i listan har redan fått en dubbelstämpel (högst en gång per 60 dagar).",
    winbackConfirm: (n) => `Ge ${n} ${n === 1 ? "kund" : "kunder"} en dubbelstämpel som gäller i 14 dagar?`,
    winbackYes: "Ja, skicka",
    winbackCancel: "Avbryt",
    winbackSuccess: (sent, date) => `Klart! ${sent} kunder fick en dubbelstämpel som gäller t.o.m. ${date}.`,
    winbackErr: "Kunde inte skicka just nu. Försök igen.",
    winbackSummary: (sent, returned) => `Senaste 60 dagarna: ${sent} fick en dubbelstämpel, ${returned} har kommit tillbaka.`,
    reportTitle: "Månadsrapport",
    reportErr: "Kunde inte hämta månadsrapporten just nu.",
    reportMonth: "Månad",
    reportInProgress: " (pågår)",
    reportNew: "ny",
    reportChange: (current, previous, previousMonth) => {
      if (previous === 0) return current > 0 ? "ny" : "";
      const pct = Math.round(((current - previous) / previous) * 100);
      return `${pct > 0 ? "+" : ""}${pct} % mot ${previousMonth}`;
    },
    reportVisits: "Besök",
    reportCustomers: "Kunder",
    reportCustomerSplit: (newCustomers, returning) => `${newCustomers} nya · ${returning} återkommande`,
    reportStamps: "Stämplar",
    reportExtraStamps: (n) => `+ ${n} extra (dubbelstämplar och lugna timmar)`,
    reportRewards: "Inlösta belöningar",
    reportRewardValue: (value) => `värde ${value} kr`,
    reportBusiestLabel: "Mest besök",
    reportBusiest: (days, hour) => `${days} kl. ${hour}–${hour + 1}`,
    reportEmpty: "Inga stämplar den här månaden.",
    reportPrint: "Skriv ut / spara som PDF",
    profileTitle: "Profil",
    profileHelp: "Det här ser kunderna i appen under Ställen. Namn, stad och antal stämplar ändras av TapPass.",
    profileReadonly: (name, city, stamps) => `${name} · ${city} · ${stamps} stämplar för belöningen`,
    profileType: "Typ av ställe",
    profileTypePlaceholder: "t.ex. Kafé",
    profileArea: "Område",
    profileAreaPlaceholder: "t.ex. Vasastan",
    profileReward: "Belöning",
    profileRewardHelp: "Visas på kortet, t.ex. En kaffe på huset",
    profileRewardShort: "Kort belöningstext",
    profileRewardShortHelp: "Används i listor, t.ex. Gratis kaffe",
    profileColor: "Färg",
    profileColorHex: "Hexfärg",
    profilePreview: "Förhandsvisning i appen",
    profileLogo: "Logga",
    profileLogoUpload: "Ladda upp logga",
    profileLogoRemove: "Ta bort logga",
    profileLogoUploading: "Laddar upp…",
    profileLogoTooLarge: "Välj en bild under 5 MB.",
    profileLogoErr: "Bilden kunde inte användas. Prova en PNG eller JPG.",
    profileAddress: "Adress",
    profileAddressPlaceholder: "Gatan 1, 123 45 Staden",
    profileDescription: "Beskrivning",
    profileDescriptionHelp: "Kort om ert ställe – visas på er sida i appen.",
    profileWebsite: "Webbplats",
    profileWebsitePlaceholder: "https://…",
    profileWebsiteInvalid: "Ange hela adressen, t.ex. https://exempel.se",
    profileInstagram: "Instagram",
    profileInstagramPlaceholder: "@ertställe",
    profileInstagramInvalid: "Bara bokstäver, siffror, punkt och understreck.",
    profileHours: "Öppettider",
    profileHoursHelp: "Öppet över midnatt? Lägg till två rader, t.ex. fre 18–24 och lör 00–02.",
    profileAddHours: "+ Lägg till tider",
    profileHoursMax: "Högst 14 rader.",
    profileSave: "Spara profil",
    profileCheckField: "Kontrollera fältet.",
    profileErr: "Kunde inte hämta profilen just nu.",
  },
  notFound: {
    title: "Sidan hittades inte",
    body: "Sidan du letar efter finns inte eller har flyttats.",
    goHome: "Till startsidan",
  },
  errorPage: {
    title: "Sidan kunde inte laddas",
    body: "Något gick fel hos oss. Du kan försöka uppdatera eller gå tillbaka hem.",
    retry: "Försök igen",
    goHome: "Till startsidan",
  },
};

const DICTS: Record<Lang, Dict> = { en: EN, sv: SV };

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: Dict }>({
  lang: "sv",
  setLang: () => {},
  t: SV,
});

export function detectPreferredLang(): Lang {
  try {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "sv") return stored;
    }
    if (typeof navigator === "undefined") return "sv";
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    if (langs.some((l) => (l ?? "").toLowerCase().startsWith("sv"))) return "sv";
    try {
      if (Intl.DateTimeFormat().resolvedOptions().timeZone === "Europe/Stockholm") return "sv";
    } catch {
      return "sv";
    }
    return langs.length && langs[0] ? "en" : "sv";
  } catch {
    return "sv";
  }
}

export function persistLang(l: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, l);
    document.documentElement.lang = l;
  } catch {
    /* noop */
  }
}

export function LanguageProvider({
  children,
  value,
  onChange,
}: {
  children: ReactNode;
  /** When provided, the provider is controlled and ignores localStorage. */
  value?: Lang;
  /** Called instead of internal setLang when the switcher is used. */
  onChange?: (l: Lang) => void;
}) {
  const [internal, setInternal] = useState<Lang>(value ?? "sv");
  const lang: Lang = value ?? internal;

  useEffect(() => {
    if (value) {
      persistLang(value);
      return;
    }
    const detected = detectPreferredLang();
    setInternal(detected);
    try {
      document.documentElement.lang = detected;
    } catch {
      /* noop */
    }
  }, [value]);

  const setLang = (l: Lang) => {
    persistLang(l);
    if (onChange) {
      onChange(l);
      return;
    }
    if (!value) setInternal(l);
  };

  return (
    <Ctx.Provider value={{ lang, setLang, t: DICTS[lang] }}>{children}</Ctx.Provider>
  );
}

export function useT() {
  return useContext(Ctx);
}

export function formatNumber(n: number, lang: Lang) {
  return new Intl.NumberFormat(lang === "sv" ? "sv-SE" : "en-US").format(n);
}