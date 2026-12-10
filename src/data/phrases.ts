export interface PhraseLanguage {
  code: string;
  bcp47: string;
  nameNl: string;
  shortLabel: string;
}

export const SUPPORTED_LANGUAGES: PhraseLanguage[] = [
  { code: 'sv', bcp47: 'sv-SE', nameNl: 'Zweeds', shortLabel: 'Zweden' },
  { code: 'da', bcp47: 'da-DK', nameNl: 'Deens', shortLabel: 'Denemarken' },
  { code: 'de', bcp47: 'de-DE', nameNl: 'Duits', shortLabel: 'Duitsland' },
  { code: 'fr', bcp47: 'fr-FR', nameNl: 'Frans', shortLabel: 'België / Frankrijk' },
  { code: 'en', bcp47: 'en-GB', nameNl: 'Engels', shortLabel: 'Internationaal' },
  { code: 'no', bcp47: 'nb-NO', nameNl: 'Noors', shortLabel: 'Noorwegen' },
  { code: 'pl', bcp47: 'pl-PL', nameNl: 'Pools', shortLabel: 'Polen' },
  { code: 'es', bcp47: 'es-ES', nameNl: 'Spaans', shortLabel: 'Spanje' },
];

export interface OfflinePhrase {
  id: string;
  category: 'laden' | 'papieren' | 'rust' | 'probleem';
  nl: string;
  translations: Record<string, string>;
}

export const OFFLINE_TRUCK_PHRASES: OfflinePhrase[] = [
  {
    id: 'arrive-unload',
    category: 'laden',
    nl: 'Goedendag, ik kom vracht lossen. Welk laadperron of dock moet ik hebben?',
    translations: {
      sv: 'Hej, jag kommer för att lossa gods. Vilken lastkaj ska jag köra till?',
      da: 'Hej, jeg kommer for at losse gods. Hvilken rampe skal jeg køre til?',
      de: 'Guten Tag, ich komme zum Abladen. Zu welcher Rampe muss ich fahren?',
      fr: 'Bonjour, je viens décharger de la marchandise. À quel quai dois-je me mettre ?',
      en: 'Hello, I am here to unload cargo. Which dock or bay should I go to?',
      no: 'Hei, jeg kommer for å losse gods. Hvilken rampe skal jeg kjøre til?',
      pl: 'Dzień dobry, przyjechałem rozładować towar. Pod którą rampę mam podjechać?',
      es: 'Buenos días, vengo a descargar mercancía. ¿A qué muelle debo ir?',
    },
  },
  {
    id: 'arrive-load',
    category: 'laden',
    nl: 'Hallo, ik kom laden met dit referentienummer. Waar mag ik parkeren?',
    translations: {
      sv: 'Hej, jag ska lasta med detta referensnummer. Var får jag parkera?',
      da: 'Hej, jeg skal læsse med dette referencenummer. Hvor må jeg parkere?',
      de: 'Hallo, ich soll mit dieser Referenznummer laden. Wo darf ich warten?',
      fr: 'Bonjour, je viens charger avec ce numéro de référence. Où puis-je stationner ?',
      en: 'Hello, I am here to load with this reference number. Where can I park?',
      no: 'Hei, jeg skal laste med dette referansenummeret. Hvor kan jeg parkere?',
      pl: 'Dzień dobry, mam załadunek z tym numerem referencyjnym. Gdzie mogę zaparkować?',
      es: 'Hola, vengo a cargar con este número de referencia. ¿Dónde puedo aparcar?',
    },
  },
  {
    id: 'forklift',
    category: 'laden',
    nl: 'Ik sta aan het dock en mijn deuren zijn open. Kunt u mij lossen?',
    translations: {
      sv: 'Jag står vid kajen och dörrarna är öppna. Kan ni lossa mig?',
      da: 'Jeg holder ved rampen og dørene er åbne. Kan I losse mig?',
      de: 'Ich stehe an der Rampe und die Türen sind offen. Können Sie mich abladen?',
      fr: 'Je suis à quai et les portes sont ouvertes. Pouvez-vous me décharger ?',
      en: 'I am at the dock with the doors open. Can you unload me?',
      no: 'Jeg står ved rampen og dørene er åpne. Kan dere losse meg?',
      pl: 'Stoję pod rampą, drzwi są otwarte. Czy mogą mnie Państwo rozładować?',
      es: 'Estoy en el muelle con las puertas abiertas. ¿Pueden descargarme?',
    },
  },
  {
    id: 'cmr-sign',
    category: 'papieren',
    nl: 'Hier is de vrachtbrief (CMR). Kunt u deze alstublieft aftekenen en stempelen?',
    translations: {
      sv: 'Här är fraktsedeln (CMR). Kan ni skriva under och stämpla den, tack?',
      da: 'Her er fragtbrevet (CMR). Vil du venligst underskrive og stemple det?',
      de: 'Hier ist der Frachtbrief (CMR). Könnten Sie ihn bitte unterschreiben und abstempeln?',
      fr: 'Voici la lettre de voiture (CMR). Pouvez-vous signer et tamponner, s’il vous plaît ?',
      en: 'Here is the CMR consignment note. Could you please sign and stamp it?',
      no: 'Her er fraktbrevet (CMR). Kan du signere og stemple det, vær så snill?',
      pl: 'Oto list przewozowy (CMR). Czy mogę prosić o podpis i pieczątkę?',
      es: 'Aquí está la carta de porte (CMR). ¿Puede firmarla y sellarla, por favor?',
    },
  },
  {
    id: 'pallets',
    category: 'papieren',
    nl: 'Heeft u lege Europallets om terug te ruilen, of moet ik een palletbon krijgen?',
    translations: {
      sv: 'Har ni tomma EUR-pallar för byte, eller kan jag få ett pallkvitto?',
      da: 'Har I tomme EUR-paller til bytte, eller kan jeg få en pallekvittering?',
      de: 'Haben Sie leere Europaletten zum Tauschen oder bekomme ich einen Palettenschein?',
      fr: 'Avez-vous des palettes Europe vides à échanger ou un bon de palettes ?',
      en: 'Do you have empty Euro pallets to exchange, or can I get a pallet voucher?',
      no: 'Har dere tomme europaller til bytte, eller kan jeg få en pallekvittering?',
      pl: 'Czy mają Państwo puste europalety na wymianę, czy dostanę kwit paletowy?',
      es: '¿Tienen palés europeos vacíos para intercambiar o un vale de palés?',
    },
  },
  {
    id: 'rest-time',
    category: 'rust',
    nl: 'Mijn rijtijd is bijna op. Mag ik vannacht op uw terrein blijven slapen in de cabine?',
    translations: {
      sv: 'Min körtid är snart slut. Får jag sova i lastbilen på ert område i natt?',
      da: 'Min køretid er snart brugt op. Må jeg overnatte i lastbilen på jeres plads i nat?',
      de: 'Meine Lenkzeit ist gleich abgelaufen. Darf ich heute Nacht auf Ihrem Gelände stehen bleiben?',
      fr: 'Mon temps de conduite est bientôt écoulé. Puis-je dormir sur votre site cette nuit ?',
      en: 'My driving hours are almost up. May I stay overnight on your premises in my cab?',
      no: 'Kjøretiden min er snart ute. Kan jeg overnatte i lastebilen på området deres i natt?',
      pl: 'Mój czas jazdy się kończy. Czy mogę zostać na noc w kabinie na Państwa terenie?',
      es: 'Se me acaba el tiempo de conducción. ¿Puedo pasar la noche en la cabina aquí?',
    },
  },
  {
    id: 'ferry-delay',
    category: 'rust',
    nl: 'De veerboot had vertraging, ik ben er over ongeveer 30 minuten.',
    translations: {
      sv: 'Färjan var försenad, jag är framme om cirka 30 minuter.',
      da: 'Færgen var forsinket, jeg er der om cirka 30 minutter.',
      de: 'Die Fähre hatte Verspätung, ich bin in etwa 30 Minuten da.',
      fr: 'Le ferry avait du retard, j’arrive dans environ 30 minutes.',
      en: 'The ferry was delayed, I will arrive in about 30 minutes.',
      no: 'Fergen var forsinket, jeg er der om cirka 30 minutter.',
      pl: 'Prom miał opóźnienie, będę na miejscu za około 30 minut.',
      es: 'El ferry tuvo retraso, llegaré en unos 30 minutos.',
    },
  },
  {
    id: 'damage-temp',
    category: 'probleem',
    nl: 'Let op: een pallet is tijdens de rit verschoven. Wilt u direct komen kijken?',
    translations: {
      sv: 'Obs: en pall har flyttat på sig under resan. Kan ni komma och titta direkt?',
      da: 'Bemærk: en palle har forskubbet sig under kørslen. Vil I komme og se på det?',
      de: 'Achtung: Eine Palette ist während der Fahrt verrutscht. Bitte schauen Sie es sich an.',
      fr: 'Attention : une palette a bougé pendant le trajet. Pouvez-vous venir vérifier ?',
      en: 'Please note: a pallet shifted during transit. Can you come inspect it right away?',
      no: 'Obs: en pall har forskjøvet seg under turen. Kan dere komme og se på den?',
      pl: 'Uwaga: jedna paleta przesunęła się w trakcie jazdy. Proszę przyjść i sprawdzić.',
      es: 'Atención: un palé se ha desplazado durante el viaje. ¿Pueden venir a verlo?',
    },
  },
];
