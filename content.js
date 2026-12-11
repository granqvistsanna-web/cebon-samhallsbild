// Innehållet i Samhället. Ändra texterna här, inget annat behöver röras.
// Ordningen här är ordningen för Föregående/Nästa och i textversionen.
// id används i länken (#/omrade/<id>) och kopplar platsen till sin plats i 3D (main.js). Ändra inte id.
// moment: valfritt, visas i kortet under strömavbrott (hint utan avbrott). {s} och {n} fylls i av sidan.
//   med/utan: texterna när växeln i avbrottspanelen står på Med batterier / Utan batterier.
// link läggs efter SITE. image/imageAlt är valfria: en bild visas överst i kortet om image finns.

export const SITE = 'https://batteriberedskap.cebonsales.workers.dev/';

// Bilden som visas i reservläget (utan WebGL). Tom tills Cebons samhällsbild ligger i source/.
export const IMAGE = { src: '', alt: 'Flygbild över ett svenskt samhälle med bostäder, skola, sjukhus, företag och en militärbas.' };

// Tidslinjen under strömavbrottet: timmar sedan elen gick, etikett, text med batterier, text utan batterier.
// Avbrottet börjar kl. 17 en vinterkväll.
export const STEPS = [
  [0, 'Nu', 'Elnätet är nere. Batterierna håller igång det viktigaste.',
    'Elnätet är nere. Det är mörkt överallt, utom där någon har tänt ett stearinljus.'],
  [0.25, '15 min', 'Trafikljusen är släckta. Butiken vid torget har batteri, så kassan och kylen går.',
    'Trafikljusen är släckta. Butiken vid torget tar inte kort och kylen blir varm.'],
  [3, '3 tim', 'Mobilmasten har tömt sin reserv och telefonerna tystnar. Radion på skolan hörs.',
    'Mobilmasten har tömt sin reserv och telefonerna tystnar. Ingen radio går, så ingen vet vad som händer.'],
  [24, '1 dygn', 'Vattentornet är tomt. Trygghetspunkten på skolan har lyst hela natten.',
    'Vattentornet är tomt. Skolan står mörk, och det finns ingen trygghetspunkt att gå till.'],
  [72, '3 dygn', 'Solen laddar batterierna på dagen. Det viktigaste är fortfarande igång.',
    'Stearinljusen börjar ta slut och mobilerna har varit döda i två dygn.'],
  [168, '7 dygn', 'En vecka utan el. Batterierna räcker, för de driver bara det viktigaste.',
    'En vecka utan el. Utan lagrad el har ingen haft ljus, samband eller information på flera dygn.'],
];

// Introt vid första besöket: raderna tonar fram en i taget medan kameran sjunker mot staden.
// Den sista står kvar, stor, när ljusen tänds.
export const INTRO = [
  'Ett vanligt samhälle en vinterkväll.',
  'Bostäder, en skola, ett sjukhus, företag och en militärbas.',
  'Allt hänger på att elen fungerar.',
  'Håll igång när elen går',
];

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
    moment: {
      title: 'Hemma i mörkret',
      hint: 'Starta ett strömavbrott och jämför ett hem med och utan batterier.',
      med: { text: 'Pannlampor, en laddad powerbank och en radio på batteri. Ni har ljus, kan nå varandra och hör vad myndigheterna säger.' },
      utan: { text: 'Lamporna är släckta och mobilen dör inom ett dygn. Utan radio vet ni inte vad som händer eller vart ni ska gå.' },
    },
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
      hint: 'Starta ett strömavbrott och se om grannarna har någonstans att gå.',
      none: 'De första är på väg.',
      count: '{n} grannar har kommit hit.',
      med: { text: 'Det är mörkt och kallt hemma. Skolan har ljus, värme, radio och laddning, så folk söker sig hit.' },
      utan: { title: 'Ingen att gå till', text: 'Skolan är lika mörk och kall som husen runt omkring. Det finns inget att samlas kring, så alla stannar hemma.' },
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
      med: {
        wait: 'Batteriet bär sjukhuset. Aggregatet startar om {s} s.',
        run: 'Aggregatet går. Batteriet bar vården under tiden och finns kvar som marginal om något krånglar.',
      },
      utan: {
        wait: 'Det är mörkt på sjukhuset och apparaterna står still. Aggregatet startar om {s} s.',
        run: 'Aggregatet går, men i mellanrummet stod vården still. Krånglar det eller tar bränslet slut finns ingen marginal.',
      },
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
    moment: {
      title: 'Butiken vid torget',
      hint: 'Starta ett strömavbrott och se vad som händer i butiken.',
      med: { text: 'Batteriet håller kyl, kassa och nätverk igång. Butiken kan hålla öppet för dem som bor här.' },
      utan: { text: 'Kassan tar inte kort och kylen blir varm. Butiken stänger och maten måste slängas.' },
    },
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
      med: { text: 'Batteriet går tyst och utan avgaser. Utanför stängslet märks det inte.' },
      utan: { text: 'Utan batteri går basen på aggregat. Det hörs på långt håll och lämnar avgaser i luften, så basen blir lättare att upptäcka.' },
    },
    link: '#myndigheter',
    cta: 'Läs mer för myndigheter',
  },
];

// Cebons produkter: klicka på ett batteri i 3D (eller "Batteriet här" i platsens kort) för att se produkten.
// PLATSHÅLLARE: namn, text och fakta är påhittade tills Cebons riktiga produkter finns. Byt bara texterna här.
// at: platsernas id där batteriet står ('torget' = det stora batteriet i mitten). link läggs efter SITE, som för platserna.
export const PRODUCTS = [
  {
    id: 'hem',
    at: ['bostader'],
    kicker: 'Exempelprodukt',
    title: 'Hembatteri',
    lead: 'Ett batteri vid huset som tar över när elen går.',
    facts: ['Kapacitet: 10 kWh (exempel)', 'Tar över på under en sekund', 'Laddas från nätet eller solceller'],
    link: '#hem',
    cta: 'Läs mer om produkten',
  },
  {
    id: 'verksamhet',
    at: ['skola', 'sjukhus', 'foretag', 'militarbas'],
    kicker: 'Exempelprodukt',
    title: 'Batteri för verksamheter',
    lead: 'Reservkraft för det som inte får stanna: kassa, kyl, samband och belysning.',
    facts: ['Kapacitet: 50–500 kWh (exempel)', 'Tyst och utan avgaser', 'Kan kopplas ihop med ett aggregat'],
    link: '#verksamheter',
    cta: 'Läs mer om produkten',
  },
  {
    id: 'lager',
    at: ['torget'],
    kicker: 'Exempelprodukt',
    title: 'Energilager för orten',
    lead: 'Ett stort batteri som håller igång gemensamma funktioner när nätet är nere.',
    facts: ['Kapacitet: flera MWh (exempel)', 'Driver gatljus och trygghetspunkter', 'Laddas när elen är billig'],
    link: '#kommuner',
    cta: 'Läs mer om produkten',
  },
];
