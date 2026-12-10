import type { RadioStation } from '../types';

export const RADIO_COUNTRIES = [
  'Nederland',
  'België',
  'Duitsland',
  'Denemarken',
  'Zweden',
  'Noorwegen',
  'Wereldwijd Non-Stop',
] as const;

export type RadioCountry = (typeof RADIO_COUNTRIES)[number];

export const RADIO_STATIONS: RadioStation[] = [
  {
    "id": "nl-bd561f63",
    "name": "Christmas Hits Radio NL",
    "country": "Nederland",
    "genre": "season · seasonal",
    "streamUrl": "https://stream06.dotpoint.nl:8006/stream",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-af6f51b1",
    "name": "Intense Radio - We love Dance 256K",
    "country": "Nederland",
    "genre": "clubhouse · dance",
    "streamUrl": "https://secure.live-streams.nl/main",
    "frequencyNote": "MP3 256k · NL"
  },
  {
    "id": "nl-b20de429",
    "name": "Sky Radio",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://www.mp3streams.nl/zender/skyradio/stream/8-mp3-128",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-f4aea998",
    "name": "Radio 10",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO10.mp3?dist=radio10_web&amp;ttag=talpa_consent:0&amp;gdpr=1&amp;gdpr_consent=CPR8CQMPR8CRCADABCNLB7CgAAAAAEJAAAAAAAAMEgKgAVAAuACAAGQARAAmgBPADEAH4AQAAjABXADvAIQARYAjgBOwCsgIpAXmAwQAsJAJAAqACAAGQARAAmABPAHeARwBeY6AWABUAEAAMgAiABMACeAGIAd4BFgCOALzHAAwALgCuAIQUgFgAVABAADIAIgATAAngBiAHeARYAjgC8ygAIAC4BOyQAEAC5KAMAEQAJgAYgB3gEcAXmQgCABMADEAO8AjgYACAK4VADACYARwBeYyAGAEwAjgC8w.YAAAAAAAA4AA",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-c0357737",
    "name": "Qmusic",
    "country": "Nederland",
    "genre": "##browserfriendly · mix",
    "streamUrl": "https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_nl_live.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-757e18f6",
    "name": "Sky Radio Christmas",
    "country": "Nederland",
    "genre": "christmas music · hits",
    "streamUrl": "https://29043.live.streamtheworld.com/SRGSTR08.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-da5d71d1",
    "name": "BNR Nieuwsradio",
    "country": "Nederland",
    "genre": "business · news",
    "streamUrl": "https://stream.bnr.nl/bnr_mp3_128_20",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-b075db07",
    "name": "JOE mp3",
    "country": "Nederland",
    "genre": "70s · 80s",
    "streamUrl": "https://icecast-qmusicnl-cdp.triple-it.nl/Joe_nl.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-f0ab0c5c",
    "name": "538 Radio",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO538.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-5cb448f8",
    "name": "NPO Radio 5",
    "country": "Nederland",
    "genre": "32 kbps · 60's",
    "streamUrl": "https://icecast.omroep.nl/radio5-sb-aac",
    "frequencyNote": "AAC 32k · NL"
  },
  {
    "id": "nl-41537cc5",
    "name": "NPO Radio 1",
    "country": "Nederland",
    "genre": "international news · interviews",
    "streamUrl": "https://icecast.omroep.nl/radio1-sb-aac",
    "frequencyNote": "AAC 32k · NL"
  },
  {
    "id": "nl-0c62b9d7",
    "name": "NPO 3FM",
    "country": "Nederland",
    "genre": "pop",
    "streamUrl": "https://icecast.omroep.nl/3fm-bb-mp3",
    "frequencyNote": "MP3 192k · NL"
  },
  {
    "id": "nl-9103990d",
    "name": "QMUSIC NEDERLAND",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://stream.qmusic.nl/qmusic/mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-383f2ed8",
    "name": "NPO Klassiek",
    "country": "Nederland",
    "genre": "classical · klassiek",
    "streamUrl": "https://icecast.omroep.nl/radio4-bb-mp3",
    "frequencyNote": "MP3 192k · NL"
  },
  {
    "id": "nl-155b08b4",
    "name": "Qmusic Het Foute Uur",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_nl_fouteuur_96.mp3",
    "frequencyNote": "MP3 96k · NL"
  },
  {
    "id": "nl-e5119b67",
    "name": "Joe",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://icecast-qmusicnl-cdp.triple-it.nl/Joe_nl.mp3?aw_0_1st.playerId=redirect",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-6618c256",
    "name": "JOE non-stop",
    "country": "Nederland",
    "genre": "non-stop music",
    "streamUrl": "https://stream.joe.nl/nonstop/mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-4e9c82d5",
    "name": "Qmusic Non-Stop",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_nl_nonstop_96.mp3",
    "frequencyNote": "MP3 96k · NL"
  },
  {
    "id": "nl-58461937",
    "name": "SkyRadio Non-Stop",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/SKYRADIOAAC.aac",
    "frequencyNote": "AAC+ 64k · NL"
  },
  {
    "id": "nl-27bc1246",
    "name": "After Hours – Melodic House & DnB",
    "country": "Nederland",
    "genre": "dance · deep house",
    "streamUrl": "https://r.bgp.rodeo/listen/after_hours/radio.mp3",
    "frequencyNote": "MP3 320k · NL"
  },
  {
    "id": "nl-0ff5e883",
    "name": "100% NL Feest",
    "country": "Nederland",
    "genre": "netherlands · nl",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/WEB01_AAC_SC",
    "frequencyNote": "AAC+ 96k · NL"
  },
  {
    "id": "nl-5e05cbdd",
    "name": "Joe 70s & 80s",
    "country": "Nederland",
    "genre": "70s · 80s",
    "streamUrl": "https://stream.joe.nl/joe/aachigh",
    "frequencyNote": "AAC+ 95k · NL"
  },
  {
    "id": "be-451491bd",
    "name": "Nostalgie Vlaanderen",
    "country": "België",
    "genre": "70's · 80's",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/NOSTALGIEWHATAFEELING.mp3?dist=radiobrowser",
    "frequencyNote": "MP3 192k · BE"
  },
  {
    "id": "be-130f37a8",
    "name": "Qmusic",
    "country": "België",
    "genre": "pop",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/qmusic_be/mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-eb08fd6e",
    "name": "Qmusic BE",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://icecast-qmusicbe-cdp.triple-it.nl/qmusic.aac",
    "frequencyNote": "AAC+ 96k · BE"
  },
  {
    "id": "be-e205d3a1",
    "name": "Joe",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/joe_fm/aac",
    "frequencyNote": "AAC+ 96k · BE"
  },
  {
    "id": "be-78fa40fb",
    "name": "Willy Radio",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://icecast-qmusicbe-cdp.triple-it.nl/willy.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-560e0caf",
    "name": "Topradio TopRetroArena",
    "country": "België",
    "genre": "90s · dance",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/TOPRETROAAC.aac",
    "frequencyNote": "AAC+ 96k · BE"
  },
  {
    "id": "be-4dad0ae3",
    "name": "MyNoise Pure Nature",
    "country": "België",
    "genre": "ambient · ambient and relaxation music",
    "streamUrl": "https://purenature-mynoise.radioca.st/stream",
    "frequencyNote": "MP3 160k · BE"
  },
  {
    "id": "be-eca42c69",
    "name": "JOE BE",
    "country": "België",
    "genre": "oldies · pop",
    "streamUrl": "https://icecast-qmusicbe-cdp.triple-it.nl/joe.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-d046dce1",
    "name": "Willy - aac",
    "country": "België",
    "genre": "aac · rock",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/willy_be/aac",
    "frequencyNote": "AAC+ 95k · BE"
  },
  {
    "id": "be-109338aa",
    "name": "joe easy",
    "country": "België",
    "genre": "smoothest songs",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/joe_easy/mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-960ee5c9",
    "name": "Fun Radio",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://funradiobe.ice.infomaniak.ch/funradiobe-high.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-364d5674",
    "name": "Nostalgie Belgique",
    "country": "België",
    "genre": "64kbps · aac",
    "streamUrl": "https://stream.rcs.revma.com/5gd04cwptg0uv",
    "frequencyNote": "AAC 128k · BE"
  },
  {
    "id": "be-a1ec55ee",
    "name": "Q Music België",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/qmusic_be/aac",
    "frequencyNote": "AAC+ 96k · BE"
  },
  {
    "id": "be-b32784aa",
    "name": "NRJ Belgique",
    "country": "België",
    "genre": "contemporary hits radio · dance",
    "streamUrl": "https://stream.rcs.revma.com/xh00fwuptg0uv",
    "frequencyNote": "AAC 128k · BE"
  },
  {
    "id": "be-df6ff128",
    "name": "JOE Christmas",
    "country": "België",
    "genre": "hits · kerstliedjes",
    "streamUrl": "https://audio-streaming.joe.be/joe-christmas.aac",
    "frequencyNote": "AAC+ 96k · BE"
  },
  {
    "id": "be-0fe4a08f",
    "name": "Joe - All the way",
    "country": "België",
    "genre": "pop",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/JOE.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-2456c34c",
    "name": "JOE 80's & 90's",
    "country": "België",
    "genre": "80's · 90's",
    "streamUrl": "https://icecast-qmusicbe-cdp.triple-it.nl/joe_80s_90s.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-bae70c5c",
    "name": "Kiosk Radio",
    "country": "België",
    "genre": "independent · music",
    "streamUrl": "https://kioskradiobxl.out.airtime.pro/kioskradiobxl_b",
    "frequencyNote": "AAC 192k · BE"
  },
  {
    "id": "be-d7c9abe2",
    "name": "Top Techno",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/TOPSPINNING.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-66617a79",
    "name": "Nostalgie 80's",
    "country": "België",
    "genre": "pop",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/NOSTALGIEWAF80.mp3",
    "frequencyNote": "MP3 192k · BE"
  },
  {
    "id": "be-053cc818",
    "name": "Willy Classix",
    "country": "België",
    "genre": "classics",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/willy_be_class_x/mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-8e34646d",
    "name": "Joe - Top 2000",
    "country": "België",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/top2000/mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "de-78012206",
    "name": "MANGORADIO",
    "country": "Duitsland",
    "genre": "music · variety",
    "streamUrl": "https://mangoradio.stream.laut.fm/mangoradio",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-0de82079",
    "name": "Bayern 3",
    "country": "Duitsland",
    "genre": "pop",
    "streamUrl": "https://dispatcher.rndfnk.com/br/br3/live/mp3/mid",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-787eda99",
    "name": "BR24",
    "country": "Duitsland",
    "genre": "news",
    "streamUrl": "https://dispatcher.rndfnk.com/br/br24/live/mp3/mid",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-44ee797f",
    "name": "WDR4",
    "country": "Duitsland",
    "genre": "oldies",
    "streamUrl": "https://wdr-wdr4-live.icecastssl.wdr.de/wdr/wdr4/live/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-87906f1e",
    "name": "OLDIE ANTENNE",
    "country": "Duitsland",
    "genre": "60's · 70's",
    "streamUrl": "https://s1-webradio.oldie-antenne.de/oldie-antenne?aw_0_1st.playerid=OldieAntenneWebPlayer",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-1f3700b5",
    "name": "Bayern 2",
    "country": "Duitsland",
    "genre": "information",
    "streamUrl": "https://dispatcher.rndfnk.com/br/br2/live/mp3/mid",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-287e1c64",
    "name": "SWR1",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://dispatcher.rndfnk.com/swr/swr1/bw/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-9e535cb5",
    "name": "NDR 2 Hamburg",
    "country": "Duitsland",
    "genre": "music · pop",
    "streamUrl": "https://icecast.ndr.de/ndr/ndr2/hamburg/mp3/128/stream.mp3?1728423809880&aggregator=web",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-6217a525",
    "name": "- 0 N - 90s on Radio",
    "country": "Duitsland",
    "genre": "90er · 90s",
    "streamUrl": "https://0n-90s.radionetz.de/0n-90s.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-0cd06e2c",
    "name": "DASDING",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://liveradio.swr.de/d245tgd/dasding/",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-9188d3aa",
    "name": "Ostseewelle",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://addrad.io/4454pjf",
    "frequencyNote": "MP3 192k · DE"
  },
  {
    "id": "de-0fd40b7b",
    "name": "SWR dasding",
    "country": "Duitsland",
    "genre": "ard · pop",
    "streamUrl": "https://liveradio.swr.de/d9zadj3/dasding/",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-312a4b18",
    "name": "SWR3 | 48k aac",
    "country": "Duitsland",
    "genre": "music",
    "streamUrl": "https://liveradio.swr.de/sw890cl/swr3/",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-68560eba",
    "name": "SWR1 – Rheinland-Pfalz | 48k aac",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://liveradio.swr.de/sw890cl/swr1rp/",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-a1736a09",
    "name": "- 0 N - Lounge on Radio",
    "country": "Duitsland",
    "genre": "ambient · chillout",
    "streamUrl": "https://0n-lounge.radionetz.de/0n-lounge.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-1e2b95f7",
    "name": "Absolut Christmas Time",
    "country": "Duitsland",
    "genre": "christmas",
    "streamUrl": "https://absolut-christmastime.live-sm.absolutradio.de/absolut-christmastime/stream/aacp",
    "frequencyNote": "AAC 128k · DE"
  },
  {
    "id": "de-69f4f771",
    "name": "NIUS",
    "country": "Duitsland",
    "genre": "80s · 90s",
    "streamUrl": "https://radio.nius.de/live?ref=radio-browser",
    "frequencyNote": "MP3 192k · DE"
  },
  {
    "id": "de-fd13051d",
    "name": "- 0 N - Classic Rock on Radio",
    "country": "Duitsland",
    "genre": "80er · 80s",
    "streamUrl": "https://0n-classicrock.radionetz.de/0n-classicrock.aac",
    "frequencyNote": "AAC+ 64k · DE"
  },
  {
    "id": "de-9607be6f",
    "name": "Schlagerparadies",
    "country": "Duitsland",
    "genre": "schlager",
    "streamUrl": "https://webstream.schlagerparadies.de/schlager30842",
    "frequencyNote": "MP3 192k · DE"
  },
  {
    "id": "de-7481adce",
    "name": "70's 80's 90's Riw Vintage Channel",
    "country": "Duitsland",
    "genre": "128 kbit/s · 128 kbps",
    "streamUrl": "https://stream.laut.fm/70s-80s-90s-riw-vintage-channel",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-3d7eb0bd",
    "name": "Bayern 1 Niederbayern / Oberpfalz",
    "country": "Duitsland",
    "genre": "oldies",
    "streamUrl": "https://dispatcher.rndfnk.com/br/br1/nbopf/mp3/mid",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-2d63a059",
    "name": "- 1 A - Weihnachten von 1A Radio",
    "country": "Duitsland",
    "genre": "christliche musik · discofox",
    "streamUrl": "https://1a-weihnachten.radionetz.de/1a-weihnachten.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "dk-d181c551",
    "name": "Julekanalen (Classic FM Jul)",
    "country": "Denemarken",
    "genre": "christmas · classic fm",
    "streamUrl": "https://netradio.julekanalen.dk/julekanalen",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-104098d5",
    "name": "Skala FM",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://netradio.skala.fm/ska8d",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-a14c1c19",
    "name": "Charlie Classical",
    "country": "Denemarken",
    "genre": "classical",
    "streamUrl": "https://ec6.yesstreaming.net:4365/stream",
    "frequencyNote": "MP3 320k · DK"
  },
  {
    "id": "dk-4d5e8076",
    "name": "Radio Soft",
    "country": "Denemarken",
    "genre": "denmark · dk",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/radiosoft_dk_mp3",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "dk-f9e1aace",
    "name": "Meditation",
    "country": "Denemarken",
    "genre": "denmark · dk",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/RP12_premium_96.aac",
    "frequencyNote": "AAC+ 96k · DK"
  },
  {
    "id": "dk-f8125a54",
    "name": "go!FM",
    "country": "Denemarken",
    "genre": "pop rock",
    "streamUrl": "https://radioserver.dk/gofm",
    "frequencyNote": "MP3 256k · DK"
  },
  {
    "id": "dk-f03cd652",
    "name": "Dansktop Kanalen",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://netradio.classicfm.dk/dansktop",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-21b4d1bd",
    "name": "Radio Alfa Midtjylland",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://radioserver.dk/alfamidt",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-31997f58",
    "name": "00's Hits",
    "country": "Denemarken",
    "genre": "denmark · dk",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/DK_HQ_RP07.aac",
    "frequencyNote": "AAC+ 96k · DK"
  },
  {
    "id": "dk-8dbeb94e",
    "name": "Radio Sydhavsoerne Lolland",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://radio1.jfmtech.dk/sydhavlolland",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "dk-adf91c97",
    "name": "Northernsounds",
    "country": "Denemarken",
    "genre": "denmark · dk",
    "streamUrl": "https://northernsounds.stream.laut.fm/northernsounds",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "dk-a401551f",
    "name": "Radio Viborg",
    "country": "Denemarken",
    "genre": "local news · pop music",
    "streamUrl": "https://webradio.radioviborg.dk/viborg",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-321a5433",
    "name": "Radio Jazz",
    "country": "Denemarken",
    "genre": "denmark · dk",
    "streamUrl": "https://radiojazzcopenhagen.out.airtime.pro/radiojazzcopenhagen_a",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-143f751d",
    "name": "Radio VLR - Classic Christmas",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://netradio.vlr.dk/popup2",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-c3f54477",
    "name": "Radio Denmark FM",
    "country": "Denemarken",
    "genre": "classic hits · hits",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/radio100_dk_mp3",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "dk-1742050b",
    "name": "Mix FM",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://hello.citrus3.com:2020/stream/mixfm",
    "frequencyNote": "MP3 256k · DK"
  },
  {
    "id": "dk-1cf2ed5b",
    "name": "00's Hits (original stream)",
    "country": "Denemarken",
    "genre": "2000s · denmark",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/DK_HQ_RP07.aac?direct=true&aisGetOriginalStream=true",
    "frequencyNote": "AAC+ 95k · DK"
  },
  {
    "id": "dk-7feafe93",
    "name": "Classic FM (Fyn)",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://netradio.classicfm.dk/cla12a",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-a3a17cb3",
    "name": "Boybands Forever",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/RP10_premium_96.aac",
    "frequencyNote": "AAC+ 95k · DK"
  },
  {
    "id": "dk-f39c3428",
    "name": "X FM K",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://uniradio.out.airtime.pro/uniradio_a",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "dk-d20c9c7c",
    "name": "SkagaFM",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://stream.probroadcast.dk/skagafm",
    "frequencyNote": "MP3 160k · DK"
  },
  {
    "id": "dk-3a9dcc21",
    "name": "Kalaallit Nunaata Radioa",
    "country": "Denemarken",
    "genre": "greenlandic broadcasting corporation · information",
    "streamUrl": "https://knr.gl/radiolivestream",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "se-01a0db86",
    "name": "Sveriges Radio P3",
    "country": "Zweden",
    "genre": "music · youth",
    "streamUrl": "https://edge1.sr.se/p3-aac-320",
    "frequencyNote": "AAC 280k · SE"
  },
  {
    "id": "se-e3c2d110",
    "name": "P4 Värmland",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p4vrml-aac-320",
    "frequencyNote": "AAC 280k · SE"
  },
  {
    "id": "se-af0682ee",
    "name": "Sveriges Radio P2",
    "country": "Zweden",
    "genre": "classical · classical music",
    "streamUrl": "https://live1.sr.se/p2-aac-128",
    "frequencyNote": "AAC 128k · SE"
  },
  {
    "id": "se-418fc299",
    "name": "Sveriges Radio P1",
    "country": "Zweden",
    "genre": "culture · news",
    "streamUrl": "https://edge1.sr.se/p1-aac-320",
    "frequencyNote": "AAC 312k · SE"
  },
  {
    "id": "se-51b2e520",
    "name": "P4 Västernorrland",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p4vnrl-mp3-96",
    "frequencyNote": "MP3 164k · SE"
  },
  {
    "id": "se-e0e2a64e",
    "name": "Disco 54",
    "country": "Zweden",
    "genre": "disco · i like radio",
    "streamUrl": "https://wr15-ice.stream.khz.se/wr15_mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-271de73b",
    "name": "REPLAY NEWS - Svenska",
    "country": "Zweden",
    "genre": "news",
    "streamUrl": "https://replaynewsse.ice.infomaniak.ch/replaynewsse-128.mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-3a7f738e",
    "name": "Retro FM Sverige",
    "country": "Zweden",
    "genre": "oldies",
    "streamUrl": "https://stream.rcs.revma.com/25knctp5vepwv",
    "frequencyNote": "AAC 128k · SE"
  },
  {
    "id": "se-ec17a150",
    "name": "SVT P1 192kps",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p1-mp3-96",
    "frequencyNote": "MP3 94k · SE"
  },
  {
    "id": "se-3a39617e",
    "name": "P4 Plus",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p4plus-mp3-96",
    "frequencyNote": "MP3 164k · SE"
  },
  {
    "id": "se-9ccab272",
    "name": "SR4- Sthlm",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p4sth-aac-32",
    "frequencyNote": "AAC 32k · SE"
  },
  {
    "id": "se-3f589db8",
    "name": "RIX FM Fresh",
    "country": "Zweden",
    "genre": "pop music",
    "streamUrl": "https://wr04-ice.stream.khz.se/wr04_mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-1953e58a",
    "name": "Power Hit Radio",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://fm04-ice.stream.khz.se/fm04_mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-4b089827",
    "name": "Power Club",
    "country": "Zweden",
    "genre": "club · i like radio",
    "streamUrl": "https://wr06-ice.stream.khz.se/wr06_mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-5c85225c",
    "name": "Northern Metal Radio Extreme",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://s2.free-shoutcast.com/stream/18092",
    "frequencyNote": "MP3 320k · SE"
  },
  {
    "id": "se-b158ac70",
    "name": "Radio Viking 101.4",
    "country": "Zweden",
    "genre": "dansband · music",
    "streamUrl": "https://n25-eu.rcs.revma.com/qp6w2wzrruhvv?rj-ttl=5&amp",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-bfb5ad64",
    "name": "SR P1",
    "country": "Zweden",
    "genre": "public service",
    "streamUrl": "https://live1.sr.se/p1-aac-32",
    "frequencyNote": "AAC 128k · SE"
  },
  {
    "id": "se-236f5c02",
    "name": "BANANRADION",
    "country": "Zweden",
    "genre": "caribbean · children",
    "streamUrl": "https://lyssna.bananradion.se/listen/bananradion/128aac",
    "frequencyNote": "AAC 128k · SE"
  },
  {
    "id": "se-73b5026f",
    "name": "P4 Västmanland",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p4vstm-mp3-96",
    "frequencyNote": "MP3 114k · SE"
  },
  {
    "id": "se-960c6720",
    "name": "Sveriges Radio - P2 Språk och musik",
    "country": "Zweden",
    "genre": "music · public radio",
    "streamUrl": "https://live1.sr.se/p2sm-aac-320",
    "frequencyNote": "AAC 312k · SE"
  },
  {
    "id": "se-db511060",
    "name": "Sveriges Radio - P4 Väst",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://live1.sr.se/p4vast-mp3-96",
    "frequencyNote": "MP3 114k · SE"
  },
  {
    "id": "se-08d0f81d",
    "name": "Dagnys Musikcafe",
    "country": "Zweden",
    "genre": "rest-europe · se",
    "streamUrl": "https://ssl-streaming.nordblommedia.se/dagny.mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "no-17be0284",
    "name": "NRK P3",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p3_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-8ea65019",
    "name": "P4 Norge (AAC HQ)",
    "country": "Noorwegen",
    "genre": "p4 · hits",
    "streamUrl": "https://p4.p4groupaudio.com/P04_AH",
    "frequencyNote": "AAC 192k · NO"
  },
  {
    "id": "no-534cdc5e",
    "name": "NRK Nyheter",
    "country": "Noorwegen",
    "genre": "news",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/nyheter_aac_h",
    "frequencyNote": "AAC+ 158k · NO"
  },
  {
    "id": "no-ebc6ab9f",
    "name": "Nrk P1 Stor-Oslo",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p1_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-cb065d86",
    "name": "NRK P2 aac_h",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p2_aac_h",
    "frequencyNote": "AAC+ 158k · NO"
  },
  {
    "id": "no-5f7bd883",
    "name": "P4 Norge (MP3 128k)",
    "country": "Noorwegen",
    "genre": "p4 · hits",
    "streamUrl": "https://p4.p4groupaudio.com/P04_MM",
    "frequencyNote": "MP3 128k · NO"
  },
  {
    "id": "no-eca68275",
    "name": "P24-7 JuleRadioen",
    "country": "Noorwegen",
    "genre": "jul",
    "streamUrl": "https://live-bauerno.sharp-stream.com/station17_no_mp3",
    "frequencyNote": "MP3 128k · NO"
  },
  {
    "id": "no-38fbe434",
    "name": "NRK Klassisk Radio",
    "country": "Noorwegen",
    "genre": "classical",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/klassisk_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-f8c657d3",
    "name": "P5 Nonstop Hits (AAC HQ)",
    "country": "Noorwegen",
    "genre": "p4 · hits",
    "streamUrl": "https://p5n.p4groupaudio.com/P05AAH",
    "frequencyNote": "AAC 192k · NO"
  },
  {
    "id": "no-28fdf384",
    "name": "P11 Dance (MP3 192k)",
    "country": "Noorwegen",
    "genre": "p4 · dance",
    "streamUrl": "https://p11.p4groupaudio.com/P11_MH",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-7b68e53c",
    "name": "NRK P3 Musikk",
    "country": "Noorwegen",
    "genre": "alternative",
    "streamUrl": "https://lyd.nrk.no/icecast/mp3/high/bkaen3z6bl/p3musikk?1768728185",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-497cedaf",
    "name": "P5 Hits (MP3 128k)",
    "country": "Noorwegen",
    "genre": "p4 · hits",
    "streamUrl": "https://p5.p4groupaudio.com/P05_MM",
    "frequencyNote": "MP3 128k · NO"
  },
  {
    "id": "no-d915596f",
    "name": "P7 Klem (AAC HQ)",
    "country": "Noorwegen",
    "genre": "p4 · 80s",
    "streamUrl": "https://p7.p4groupaudio.com/P07_AH",
    "frequencyNote": "AAC 191k · NO"
  },
  {
    "id": "no-6f4fe23b",
    "name": "Klem FM",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://p7.p4groupaudio.com/P07_MM",
    "frequencyNote": "MP3 128k · NO"
  },
  {
    "id": "no-45e331f5",
    "name": "NRJ Norge",
    "country": "Noorwegen",
    "genre": "pop · hits",
    "streamUrl": "https://live-bauerno.sharp-stream.com/kiss_no_mp3",
    "frequencyNote": "MP3 128k · NO"
  },
  {
    "id": "no-f7050f2a",
    "name": "NRK P1 Rogaland",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://lyd.nrk.no/icecast/aac/high/s0w7hwn47m/p1_dk9",
    "frequencyNote": "AAC+ 158k · NO"
  },
  {
    "id": "no-bb38c058",
    "name": "Radio Rock (NO)",
    "country": "Noorwegen",
    "genre": "classic rock · pop rock",
    "streamUrl": "https://live-bauerno.sharp-stream.com/radiorock_no_mp3",
    "frequencyNote": "MP3 128k · NO"
  },
  {
    "id": "no-6cef8379",
    "name": "NRK P1 Innlandet",
    "country": "Noorwegen",
    "genre": "nrk",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p1_dk14_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-02dc8fb4",
    "name": "NRK MP3",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/mp3_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-6a719dc0",
    "name": "Nrk p1 Hordaland",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p1_dk8_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-d974196b",
    "name": "P4 – Lyden av Norge",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://p4.p4groupaudio.com/P04_MH",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-cbc70a3c",
    "name": "P6 Rock",
    "country": "Noorwegen",
    "genre": "no · norway",
    "streamUrl": "https://p6.p4groupaudio.com/P06_MH",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "int-240d28b9",
    "name": "SWR3",
    "country": "Wereldwijd Non-Stop",
    "genre": "news · pop",
    "streamUrl": "https://liveradio.swr.de/sw282p3/swr3/play.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "int-8d500dcb",
    "name": "Nostalgic Bollywood 90s",
    "country": "Wereldwijd Non-Stop",
    "genre": "90s · bollywood",
    "streamUrl": "https://www.desizoneradio.com/relay3",
    "frequencyNote": "MP3 128k · IN"
  },
  {
    "id": "int-b2cbd1fd",
    "name": "1LIVE",
    "country": "Wereldwijd Non-Stop",
    "genre": "ard · pop",
    "streamUrl": "https://wdr-1live-live.icecastssl.wdr.de/wdr/1live/live/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "int-e723f7f8",
    "name": "ORF Hitradio Ö3 | HQ",
    "country": "Wereldwijd Non-Stop",
    "genre": "orf · pop",
    "streamUrl": "https://orf-live.ors-shoutcast.at/oe3-q2a",
    "frequencyNote": "MP3 192k · AT"
  },
  {
    "id": "int-fcfb0919",
    "name": "AR RADIO",
    "country": "Wereldwijd Non-Stop",
    "genre": "hits · jazz",
    "streamUrl": "https://free.rcast.net/200660",
    "frequencyNote": "MP3 32k · IN"
  },
  {
    "id": "int-0a1e0bb0",
    "name": "Gold",
    "country": "Wereldwijd Non-Stop",
    "genre": "classic hits · national",
    "streamUrl": "https://media-ssl.musicradio.com/GoldMP3",
    "frequencyNote": "MP3 128k · GB"
  },
  {
    "id": "int-52bb00fe",
    "name": "Heart 90s",
    "country": "Wereldwijd Non-Stop",
    "genre": "90s · national",
    "streamUrl": "https://media-ssl.musicradio.com/Heart90sMP3",
    "frequencyNote": "MP3 128k · GB"
  },
  {
    "id": "int-9f5d0645",
    "name": "talkSPORT",
    "country": "Wereldwijd Non-Stop",
    "genre": "news",
    "streamUrl": "https://radio.talksport.com/stream",
    "frequencyNote": "AAC 64k · GB"
  },
  {
    "id": "int-478fd7f4",
    "name": "Smooth Chill",
    "country": "Wereldwijd Non-Stop",
    "genre": "chillout · national",
    "streamUrl": "https://media-ssl.musicradio.com/ChillMP3",
    "frequencyNote": "MP3 128k · GB"
  },
  {
    "id": "int-a781a6da",
    "name": "RFI-Chinese",
    "country": "Wereldwijd Non-Stop",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://rfienchinois64k.ice.infomaniak.ch/rfienchinois-64.mp3",
    "frequencyNote": "MP3 64k · FR"
  },
  {
    "id": "int-6675d9a2",
    "name": "Christmas Vinyl HD",
    "country": "Wereldwijd Non-Stop",
    "genre": "christian · christmas",
    "streamUrl": "https://walmradio.com:8443/christmas?type=.mp3",
    "frequencyNote": "MP3 320k · US"
  },
  {
    "id": "int-bd1c441c",
    "name": "Classic FM HD",
    "country": "Wereldwijd Non-Stop",
    "genre": "classical",
    "streamUrl": "https://ice-sov.musicradio.com/ClassicFMHD?hdauth=:2000000000:a290d4b39a16153061d4c743008b9fe8d424a7e5ec6469d40acf51fdcd336e80",
    "frequencyNote": "AAC 192k · GB"
  },
  {
    "id": "int-03c2c0cb",
    "name": "Radio Marca",
    "country": "Wereldwijd Non-Stop",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://www.marca.com/radio/geoblock/getSrcApp.php?dial=Nacional&dist=radiomarcaweb",
    "frequencyNote": "MP3 128k · ES"
  },
  {
    "id": "int-de7b0868",
    "name": "Radio Udaan",
    "country": "Wereldwijd Non-Stop",
    "genre": "bollywood · culture",
    "streamUrl": "https://stream.radioudaan.com/listen/radio_udaan/radio.mp3",
    "frequencyNote": "MP3 256k · IN"
  },
  {
    "id": "int-1e13ed4e",
    "name": "FM4 | ORF | HQ",
    "country": "Wereldwijd Non-Stop",
    "genre": "orf · alternative mainstream",
    "streamUrl": "https://orf-live.ors-shoutcast.at/fm4-q2a",
    "frequencyNote": "MP3 192k · AT"
  },
  {
    "id": "int-6e36299b",
    "name": "RAC1 +1",
    "country": "Wereldwijd Non-Stop",
    "genre": "cultural · live sports",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/RAC_MES_1.mp3",
    "frequencyNote": "MP3 96k · ES"
  },
  {
    "id": "int-4c66701a",
    "name": "80 Hits Brasil",
    "country": "Wereldwijd Non-Stop",
    "genre": "80's · 80s",
    "streamUrl": "https://stm5.painelcast.com:7662/stream",
    "frequencyNote": "AAC+ 104k · BR"
  },
  {
    "id": "int-fa76f16f",
    "name": "Heart Dance",
    "country": "Wereldwijd Non-Stop",
    "genre": "dance · national",
    "streamUrl": "https://media-ssl.musicradio.com/HeartDanceMP3",
    "frequencyNote": "MP3 128k · GB"
  },
  {
    "id": "int-f760fce4",
    "name": "France Inter",
    "country": "Wereldwijd Non-Stop",
    "genre": "news talk",
    "streamUrl": "https://icecast.radiofrance.fr/franceinter-hifi.aac",
    "frequencyNote": "AAC 192k · FR"
  },
  {
    "id": "int-97b1aec1",
    "name": "Radio RMF FM",
    "country": "Wereldwijd Non-Stop",
    "genre": "classical",
    "streamUrl": "https://rs202-krk.rmfstream.pl/rmf_fm",
    "frequencyNote": "MP3 128k · PL"
  },
  {
    "id": "int-ae209b3a",
    "name": "Absolut Relax",
    "country": "Wereldwijd Non-Stop",
    "genre": "relax",
    "streamUrl": "https://absolut-relax.live-sm.absolutradio.de/absolut-relax/stream/aacp?maxvbr=3",
    "frequencyNote": "AAC 128k · DE"
  },
  {
    "id": "int-183223f7",
    "name": "Prambors FM",
    "country": "Wereldwijd Non-Stop",
    "genre": "pop",
    "streamUrl": "https://stream.rcs.revma.com/h77wwp48kxcwv",
    "frequencyNote": "AAC 128k · ID"
  }
];

export interface OfflineAudioPreset {
  id: string;
  kind: 'music' | 'sound';
  title: string;
  subtitle: string;
  bpm: number;
  chords: number[][];
  bassNotes: number[];
  leadScale: number[];
  waveform: OscillatorType;
  noiseLevel: number;
  noiseFilterHz: number;
  waveLfoHz?: number;
  kickLevel: number;
  hatLevel: number;
  crackleLevel?: number;
}

export const OFFLINE_AUDIO_PRESETS: OfflineAudioPreset[] = [
  // 6 Non-Stop Muziek-Kanalen (eindeloos melodisch)
  {
    id: 'nonstop-highway-synth',
    kind: 'music',
    title: 'Non-Stop Highway Synthwave',
    subtitle: 'Doorlopende nachtrit-muziek met baslijn, synth-akkoorden en melodie',
    bpm: 112,
    chords: [
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
      [196.0, 246.94, 293.66], // G
      [146.83, 185.0, 220.0],  // D
    ],
    bassNotes: [82.41, 65.41, 98.0, 73.42],
    leadScale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
    waveform: 'sawtooth',
    noiseLevel: 0.01,
    noiseFilterHz: 700,
    kickLevel: 0.28,
    hatLevel: 0.08,
  },
  {
    id: 'nonstop-lofi-cab',
    kind: 'music',
    title: 'Non-Stop Chill & Lo-Fi Cabine',
    subtitle: 'Warme jazz-akkoorden, zachte e-piano en regenruis voor ontspannen rijden',
    bpm: 82,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ],
    bassNotes: [87.31, 82.41, 73.42, 65.41],
    leadScale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    waveform: 'triangle',
    noiseLevel: 0.035,
    noiseFilterHz: 550,
    kickLevel: 0.18,
    hatLevel: 0.05,
  },
  {
    id: 'nonstop-nordic-country',
    kind: 'music',
    title: 'Non-Stop Nordic Country & Akoestisch',
    subtitle: 'Doorlopende tokkelmelodie met wandelende bas voor lange snelwegen',
    bpm: 98,
    chords: [
      [196.0, 246.94, 293.66], // G
      [146.83, 185.0, 220.0],  // D
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
    ],
    bassNotes: [98.0, 73.42, 82.41, 65.41],
    leadScale: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33],
    waveform: 'triangle',
    noiseLevel: 0.008,
    noiseFilterHz: 600,
    kickLevel: 0.22,
    hatLevel: 0.06,
  },
  {
    id: 'nonstop-night-house',
    kind: 'music',
    title: 'Non-Stop Nachtrit Deep House',
    subtitle: 'Strakke 4-on-the-floor puls en diepe bas om scherp te blijven in de nacht',
    bpm: 120,
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [130.81, 164.81, 196.0], // C
      [196.0, 246.94, 293.66], // G
    ],
    bassNotes: [55.0, 87.31, 65.41, 98.0],
    leadScale: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
    waveform: 'sawtooth',
    noiseLevel: 0.012,
    noiseFilterHz: 900,
    kickLevel: 0.34,
    hatLevel: 0.1,
  },
  {
    id: 'nonstop-piano-road',
    kind: 'music',
    title: 'Non-Stop Piano & Melodie',
    subtitle: 'Rustige vloeiende pianoklanken voor regenachtige ritten of pauzes',
    bpm: 74,
    chords: [
      [130.81, 164.81, 196.0], // C
      [196.0, 246.94, 293.66], // G
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
    ],
    bassNotes: [65.41, 98.0, 110.0, 87.31],
    leadScale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    waveform: 'sine',
    noiseLevel: 0.015,
    noiseFilterHz: 450,
    kickLevel: 0,
    hatLevel: 0,
  },
  {
    id: 'nonstop-road-rock',
    kind: 'music',
    title: 'Non-Stop Trucker Rock Riff',
    subtitle: 'Stevige nonstop gitaar-synth riff met bas en drumgroove',
    bpm: 116,
    chords: [
      [164.81, 246.94, 329.63], // E5
      [196.0, 293.66, 392.0],   // G5
      [220.0, 329.63, 440.0],   // A5
      [146.83, 220.0, 293.66],  // D5
    ],
    bassNotes: [82.41, 98.0, 110.0, 73.42],
    leadScale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
    waveform: 'sawtooth',
    noiseLevel: 0.015,
    noiseFilterHz: 1100,
    kickLevel: 0.32,
    hatLevel: 0.09,
  },

  // 6 Slaap- & Cabine-omgevingsgeluiden (werken eindeloos zonder internet)
  {
    id: 'sound-cab-rain',
    kind: 'sound',
    title: 'Regen op het Cabinedak',
    subtitle: 'Zachte constante regen om snel in slaap te vallen op de parking',
    bpm: 60,
    chords: [[82.41, 123.47, 164.81]],
    bassNotes: [82.41],
    leadScale: [],
    waveform: 'sine',
    noiseLevel: 0.14,
    noiseFilterHz: 950,
    kickLevel: 0,
    hatLevel: 0,
  },
  {
    id: 'sound-baltic-sea',
    kind: 'sound',
    title: 'Baltische Zee & Golven',
    subtitle: 'Rollende golven op het strand of langs de veerboot',
    bpm: 60,
    chords: [[98.0, 146.83, 196.0]],
    bassNotes: [98.0],
    leadScale: [],
    waveform: 'sine',
    noiseLevel: 0.16,
    noiseFilterHz: 620,
    waveLfoHz: 0.14,
    kickLevel: 0,
    hatLevel: 0,
  },
  {
    id: 'sound-ferry-cabin',
    kind: 'sound',
    title: 'Veerboot Hut & Scheepsbrom',
    subtitle: 'Constante warme scheepsresonantie voor tijdens de overtocht',
    bpm: 60,
    chords: [[65.41, 98.0, 130.81]],
    bassNotes: [65.41],
    leadScale: [],
    waveform: 'triangle',
    noiseLevel: 0.12,
    noiseFilterHz: 260,
    kickLevel: 0,
    hatLevel: 0,
  },
  {
    id: 'sound-nordic-wind',
    kind: 'sound',
    title: 'Noordelijke Wind & Dennembos',
    subtitle: 'Kalm ruisende wind voor diepe ontspanning in de cabine',
    bpm: 60,
    chords: [[110.0, 164.81, 220.0]],
    bassNotes: [110.0],
    leadScale: [],
    waveform: 'sine',
    noiseLevel: 0.13,
    noiseFilterHz: 520,
    waveLfoHz: 0.22,
    kickLevel: 0,
    hatLevel: 0,
  },
  {
    id: 'sound-brown-sleep',
    kind: 'sound',
    title: 'Diepe Nachtrust (Brown Noise)',
    subtitle: 'Dempt koelmotoren en langsrijdende trucks naast je slaapcabine',
    bpm: 60,
    chords: [],
    bassNotes: [],
    leadScale: [],
    waveform: 'sine',
    noiseLevel: 0.24,
    noiseFilterHz: 320,
    kickLevel: 0,
    hatLevel: 0,
  },
  {
    id: 'sound-fireplace',
    kind: 'sound',
    title: 'Warm Haardvuur & Knispering',
    subtitle: 'Gezellige warme achtergrondgloed en zacht haardvuur na de rit',
    bpm: 72,
    chords: [[146.83, 220.0]],
    bassNotes: [73.42],
    leadScale: [],
    waveform: 'sine',
    noiseLevel: 0.1,
    noiseFilterHz: 480,
    crackleLevel: 0.14,
    kickLevel: 0,
    hatLevel: 0,
  },
];
