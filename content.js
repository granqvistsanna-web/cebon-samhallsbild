// Innehållet i Samhället. Ändra texterna här, inget annat behöver röras.
// Ordningen här är ordningen för Föregående/Nästa och i textversionen.
// id används i länken (#/omrade/<id>) och kopplar platsen till sin plats i 3D (main.js). Ändra inte id.
// moment: valfritt, visas i kortet under strömavbrott (hint utan avbrott). {s} och {n} fylls i av sidan.
// link läggs efter SITE. image/imageAlt är valfria: en bild visas överst i kortet om image finns.

export const SITE = 'https://batteriberedskap.cebonsales.workers.dev/';

// Bilden som visas i reservläget (utan WebGL). Tom tills Cebons samhällsbild ligger i source/.
export const IMAGE = { src: '', alt: 'Flygbild över ett svenskt samhälle med bostäder, skola, sjukhus, företag och en militärbas.' };

export const PLACES = [
  {
    id: 'bostader',
    title: 'Bostäder',
    kicker: 'Hushåll',
    lead: 'Ljus, en telefon som fungerar och ett sätt att ta emot viktig information.',
    text: [
      'Myndigheterna råder alla som kan att klara sig en vecka utan hjälp från samhället. När elen går är det några få saker som gör störst skillnad.',
      'Du behöver inte driva hela hemmet. Ett batteri tar över direkt och tyst, utan avgaser, och räcker längre när det bara driver det som måste vara igång.',
      'En vanlig dag gör batteriet också nytta: det kapar effekttoppar och lagrar solel till kvällen.',
    ],
    keeps: ['Belysning', 'Kylskåp', 'Laddning av mobilen', 'Radio'],
    link: '#privatpersoner',
    cta: 'Så förbereder du hemmet',
  },
  {
    id: 'skola',
    title: 'Skola',
    kicker: 'Trygghetspunkt',
    lead: 'När det blir allvar kan skolan bli platsen där grannar möts.',
    text: [
      'Vid allvarliga störningar öppnar kommunen trygghetspunkter: bemannade platser dit man kan gå för information, värme och stöd. Skolan ligger ofta nära där folk bor.',
      'Ett batterikit gör punkten användbar från första minuten: belysning, radio, laddade sambandsmedel och en plats att ladda mobiler.',
      'Dimensionera för de funktioner som måste vara igång, inte för hela skolan.',
    ],
    keeps: ['Belysning', 'Radio och sambandsmedel', 'Laddplats för mobiler'],
    moment: {
      title: 'Grannarna kommer',
      hint: 'Starta ett strömavbrott och se grannarna gå hit med ficklampor.',
      text: 'Det är mörkt och kallt hemma. Skolan har ljus, värme, radio och laddning, så folk söker sig hit.',
      none: 'De första är på väg.',
      count: '{n} grannar har kommit hit.',
    },
    link: '#kommuner',
    cta: 'Läs mer för kommuner',
  },
  {
    id: 'sjukhus',
    title: 'Sjukhus',
    kicker: 'Vård',
    lead: 'Vården kan inte vänta på att strömmen kommer tillbaka.',
    text: [
      'Ett sjukhus har reservkraft, men ett aggregat behöver tid att starta och bränsle för att gå. Det är i mellanrummet det blir känsligt.',
      'Ett batteri tar över direkt och tyst och bär det viktigaste tills aggregaten är igång. Sedan finns det kvar som en marginal om något krånglar.',
    ],
    keeps: ['Medicinteknisk utrustning', 'Belysning', 'Journalsystem och IT', 'Kommunikation'],
    moment: {
      title: 'Mellanrummet',
      hint: 'Starta ett strömavbrott och se vad som händer innan aggregatet är igång.',
      wait: 'Batteriet bär sjukhuset. Aggregatet startar om {s} s.',
      run: 'Aggregatet går. Batteriet bar vården under tiden och finns kvar som marginal om något krånglar.',
      again: 'Visa igen',
    },
    link: '#myndigheter',
    cta: 'Läs mer för myndigheter',
  },
  {
    id: 'foretag',
    title: 'Företag',
    kicker: 'Kontinuitet',
    lead: 'Det som håller verksamheten igång håller också vardagen igång för andra.',
    text: [
      'När elen går stannar mer än lamporna. Kylen blir varm, kassan slutar ta betalt och telefonerna tystnar.',
      'Ett batterilager kan hålla de viktigaste delarna igång: kyl och frys, betalningar och kommunikation. Dimensionera för det som måste fungera, inte för hela huset.',
      'En vanlig dag kapar samma batteri effekttoppar och lagrar solel, så det gör nytta även när inget händer.',
    ],
    keeps: ['Kylrum och frys', 'Kassa och betalningar', 'Nätverk och telefoni'],
    link: '#verktyg',
    cta: 'Till verktygen',
  },
  {
    id: 'militarbas',
    title: 'Militärbas',
    kicker: 'Totalförsvar',
    lead: 'Kraft som inte hörs och inte lämnar spår i luften.',
    text: [
      'Totalförsvaret behöver el som fungerar även när samhället runt omkring är mörkt.',
      'Ett batteri går utan motorljud och utan avgaser. Det ger en lägre signatur än ett aggregat.',
      'Ett aggregat behöver starttid och bränsle. Batteriet tar över direkt och kan laddas när det passar, från nätet, solceller eller ett aggregat.',
    ],
    keeps: ['Ledning och samband', 'Belysning', 'Laddning av utrustning'],
    moment: {
      title: 'Batteri eller aggregat',
      hint: 'Starta ett strömavbrott och jämför ett batteri med ett aggregat.',
      batt: 'Batteriet går tyst och utan avgaser. Utanför stängslet märks det inte.',
      gen: 'Ett aggregat hörs på långt håll och lämnar avgaser i luften. Basen blir lättare att upptäcka.',
      options: ['Batteri', 'Aggregat'],
    },
    link: '#myndigheter',
    cta: 'Läs mer för myndigheter',
  },
];
