/*
  MWK – Kennisartikelen voor de LinkedIn-tool (nieuws/linkedin-post.html)

  Per artikel staat hier de informatie waarmee de tool een LinkedIn-post maakt:
  - posttekst      → {link} wordt automatisch vervangen door de link naar het artikel
  - beeldtitel     → korte kop op de afbeelding (laat leeg om de artikeltitel te gebruiken)
  - slides         → de pagina's van de carrousel (PDF). De eerste (cover) en laatste (contact)
                     slide maakt de tool zelf; hier staan alleen de inhoudsslides.
                     Houd het kort: een titel en 3 à 4 punten per slide.

  Nieuw artikel? Zet een nieuw blok bovenaan de lijst (nieuwste eerst).
*/
window.MWK_ARTIKELEN = [
  {
    slug: 'onderhoudscontracten-nieuwe-vve',
    url: 'https://www.mwk.nl/nieuws/onderhoudscontracten-nieuwe-vve.html',
    titel: 'Nieuw complex, nieuwe VvE: welke onderhoudscontracten regelt u als eerste?',
    beeldtitel: 'Nieuw complex, nieuwe VvE: welke onderhoudscontracten regelt u als eerste?',
    categorie: 'VvE & vastgoedbeheer',
    datum: '2026-11-25',
    afbeelding: '../images/nieuws/nieuw-complex-vve.jpg',
    linkvoorbeeld: '../images/nieuws/nieuw-complex-vve-og.jpg',

    posttekst:
`De sleutels zijn uitgereikt. De VvE is opgericht. En dan?

Een nieuw appartementencomplex lijkt de eerste jaren weinig onderhoud nodig te hebben. Toch bepalen de keuzes die een VvE-bestuur nú maakt hoe het gebouw er over tien jaar bij staat, en wat dat dan kost.

Technisch onderhoud regelen de meeste besturen snel, omdat het moet. Drie contracten worden vaak onderschat:

→ Schoonmaak van algemene ruimten
Spreek resultaat af in plaats van uren, en kies een vast team dat het complex kent. Nieuwe vloeren, natuursteen en rvs vragen om de juiste aanpak.

→ Glas- en gevelreiniging
Glas meestal 4 tot 6 keer per jaar. Neem gevelreiniging op in het MJOP, zodat u later geen dure, ingrijpende reiniging nodig hebt.

→ Huismeesterdiensten
Eén vast aanspreekpunt in het complex, dat gebreken signaleert zolang ze nog binnen de garantietermijn vallen.

Onze tip: breng deze drie diensten onder bij één partij. Eén planning, één contract en één aanspreekpunt. Dat scheelt het bestuur veel afstemming.

In ons nieuwe artikel zetten we alles op een rij, inclusief de basis: MJOP, reservefonds en de opleverfase.

👉 Lees het volledige artikel: {link}

#VvE #Vastgoedbeheer #Nieuwbouw #Schoonmaak #Huismeester #GlasEnGevelreiniging`,

    slides: [
      {
        label: 'De basis',
        titel: 'Eerst het fundament, dan de contracten',
        punten: [
          { kop: 'MJOP en reservefonds', tekst: 'Wettelijk verplicht: op basis van een MJOP of minimaal 0,5% van de herbouwwaarde.' },
          { kop: 'Opleverpunten vastleggen', tekst: 'Gebreken in algemene ruimten melden binnen de garantietermijn.' },
          { kop: 'Verzekeringen', tekst: 'Opstalverzekering voor het complex en aansprakelijkheid voor het bestuur.' }
        ]
      },
      {
        label: 'Het overzicht',
        titel: 'Deze contracten heeft bijna elk nieuw complex nodig',
        punten: [
          { kop: 'Technisch onderhoud', tekst: 'Lift, brandmelding, noodverlichting, deuren en intercom.' },
          { kop: 'Groenonderhoud', tekst: 'Binnentuinen, daktuinen en groenstroken.' },
          { kop: 'Schoonmaak, glas & gevel, huismeester', tekst: 'Vaak onderschat, terwijl bewoners juist dit elke dag merken.' }
        ]
      },
      {
        label: '1 · Schoonmaak',
        titel: 'Schoonmaak van algemene ruimten',
        punten: [
          { kop: 'Duidelijk programma van eisen', tekst: 'Welke ruimten, welke werkzaamheden en hoe vaak?' },
          { kop: 'Resultaat in plaats van uren', tekst: 'Spreek een kwaliteitsniveau af en hoe dat gecontroleerd wordt.' },
          { kop: 'Juiste aanpak voor nieuwe materialen', tekst: 'Natuursteen, rvs en glas vragen om de juiste middelen.' },
          { kop: 'Een vast team', tekst: 'Medewerkers die het complex kennen.' }
        ]
      },
      {
        label: '2 · Glas & gevel',
        titel: 'Glas- en gevelreiniging',
        punten: [
          { kop: 'Glas 4 tot 6 keer per jaar', tekst: 'Vaker aan een drukke weg of aan het water.' },
          { kop: 'Veilig werken op hoogte', tekst: 'Hoogwerker, osmose of dakankers, die periodiek gekeurd worden.' },
          { kop: 'Gevelreiniging in het MJOP', tekst: 'Een vaste cyclus voorkomt een dure, ingrijpende reiniging later.' }
        ]
      },
      {
        label: '3 · Huismeester',
        titel: 'Huismeesterdiensten: de ogen en oren van de VvE',
        punten: [
          { kop: 'Vaste rondgangen', tekst: 'Algemene ruimten, installaties en buitenruimte.' },
          { kop: 'Signaleren en melden', tekst: 'Lekkages, storingen en schade worden snel doorgegeven.' },
          { kop: 'Kleine werkzaamheden', tekst: 'Lamp vervangen, deurdranger afstellen, opruimen.' },
          { kop: 'Opleverpunten op tijd', tekst: 'Gebreken gemeld binnen de garantietermijn.' }
        ]
      },
      {
        label: 'Checklist',
        titel: 'Waar let u op bij het contract?',
        punten: [
          { kop: 'Looptijd met evaluatiemoment', tekst: 'Na het eerste jaar kunt u bijsturen.' },
          { kop: 'Heldere prijsafspraken', tekst: 'Wat zit erin, wat niet, en hoe wordt er geïndexeerd?' },
          { kop: 'Rapportage', tekst: 'Inzicht in wat er gedaan is en wat er opvalt.' },
          { kop: 'Eén aanspreekpunt', tekst: 'Eén planning, één contract, minder afstemming.' }
        ]
      }
    ]
  }
];
