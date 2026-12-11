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
    "id": "nl-p-sky",
    "name": "Sky Radio",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Hits",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/SKYRADIO.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-npo2",
    "name": "NPO Radio 2",
    "country": "Nederland",
    "genre": "Pop · Classics · Top 2000",
    "streamUrl": "https://icecast.omroep.nl/radio2-bb-mp3",
    "frequencyNote": "MP3 192k · NL"
  },
  {
    "id": "nl-p-538",
    "name": "Radio 538",
    "country": "Nederland",
    "genre": "Hits · Dance · Top 40",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO538.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-qmusic",
    "name": "Qmusic Nederland",
    "country": "Nederland",
    "genre": "Hits · Pop · Non-stop",
    "streamUrl": "https://stream.qmusic.nl/qmusic/mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-r10",
    "name": "Radio 10",
    "country": "Nederland",
    "genre": "De Grootste Hits Aller Tijden",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO10.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-npo1",
    "name": "NPO Radio 1",
    "country": "Nederland",
    "genre": "Nieuws · Sport · Info",
    "streamUrl": "https://icecast.omroep.nl/radio1-bb-mp3",
    "frequencyNote": "MP3 192k · NL"
  },
  {
    "id": "nl-p-100nl",
    "name": "100% NL",
    "country": "Nederland",
    "genre": "Nederlandstalig & Pop",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/100PNL_MP3_SC",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-veronica",
    "name": "Radio Veronica",
    "country": "Nederland",
    "genre": "Pop · Rock · 80s & 90s",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/VERONICA.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-joe",
    "name": "JOE Nederland",
    "country": "Nederland",
    "genre": "70s · 80s · 90s Classics",
    "streamUrl": "https://stream.joe.nl/joe/mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-slam",
    "name": "SLAM!",
    "country": "Nederland",
    "genre": "Dance · Hits · MixMarathon",
    "streamUrl": "https://stream.slam.nl/slam_mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-3fm",
    "name": "NPO 3FM",
    "country": "Nederland",
    "genre": "Pop · Rock · Alternative",
    "streamUrl": "https://icecast.omroep.nl/3fm-bb-mp3",
    "frequencyNote": "MP3 192k · NL"
  },
  {
    "id": "nl-p-npo5",
    "name": "NPO Radio 5",
    "country": "Nederland",
    "genre": "Oldies · Nostalgie · 60s-80s",
    "streamUrl": "https://icecast.omroep.nl/radio5-bb-mp3",
    "frequencyNote": "MP3 192k · NL"
  },
  {
    "id": "nl-p-bnr",
    "name": "BNR Nieuwsradio",
    "country": "Nederland",
    "genre": "Nieuws · Verkeer · Info",
    "streamUrl": "https://stream.bnr.nl/bnr_mp3_128_20",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-sublime",
    "name": "Sublime",
    "country": "Nederland",
    "genre": "Soul · Funk · Jazz",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/SUBLIME.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-kink",
    "name": "KINK",
    "country": "Nederland",
    "genre": "Alternative · Rock",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/KINK.mp3",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-kinkdist",
    "name": "KINK Distortion",
    "country": "Nederland",
    "genre": "Metal · Hard Rock · Heavy",
    "streamUrl": "https://29325.live.streamtheworld.com/KINK_DISTORTION_SC",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "nl-p-arrow",
    "name": "Arrow Classic Rock",
    "country": "Nederland",
    "genre": "Classic Rock · Hard Rock",
    "streamUrl": "https://stream.player.arrow.nl/arrow",
    "frequencyNote": "MP3 128k · NL"
  },
  {
    "id": "be-p-q",
    "name": "Qmusic België",
    "country": "België",
    "genre": "Hits · Pop",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/qmusic_be/mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-p-joe",
    "name": "JOE België",
    "country": "België",
    "genre": "Pop · 80s & 90s Hits",
    "streamUrl": "https://icecast-qmusicbe-cdp.triple-it.nl/joe.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-p-nost",
    "name": "Nostalgie Vlaanderen",
    "country": "België",
    "genre": "70s · 80s · Classics",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/NOSTALGIEWHATAFEELING.mp3",
    "frequencyNote": "MP3 192k · BE"
  },
  {
    "id": "be-p-willy",
    "name": "Willy Radio",
    "country": "België",
    "genre": "Rock · Metal · Alternative",
    "streamUrl": "https://icecast-qmusicbe-cdp.triple-it.nl/willy.mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "be-p-willyx",
    "name": "Willy Classix",
    "country": "België",
    "genre": "Classic Rock · Hard Rock",
    "streamUrl": "https://streams.radio.dpgmedia.cloud/redirect/willy_be_class_x/mp3",
    "frequencyNote": "MP3 128k · BE"
  },
  {
    "id": "de-p-ndr2",
    "name": "NDR 2",
    "country": "Duitsland",
    "genre": "Pop · Nieuws · Verkeer",
    "streamUrl": "https://icecast.ndr.de/ndr/ndr2/niedersachsen/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-p-ndr1",
    "name": "NDR 1 Niedersachsen",
    "country": "Duitsland",
    "genre": "Oldies · Pop · Regionaal",
    "streamUrl": "https://icecast.ndr.de/ndr/ndr1niedersachsen/hannover/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-p-njoy",
    "name": "N-JOY",
    "country": "Duitsland",
    "genre": "Hits · Pop · Dance",
    "streamUrl": "https://icecast.ndr.de/ndr/njoy/live/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-p-antbay",
    "name": "Antenne Bayern",
    "country": "Duitsland",
    "genre": "Hits · Pop · Top 40",
    "streamUrl": "https://stream.antenne.de/antenne/stream/mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-p-swr3",
    "name": "SWR3",
    "country": "Duitsland",
    "genre": "Pop · Hits · Verkeer",
    "streamUrl": "https://liveradio.swr.de/sw282p3/swr3/play.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-p-wdr4",
    "name": "WDR 4",
    "country": "Duitsland",
    "genre": "Oldies · Classics",
    "streamUrl": "https://wdr-wdr4-live.icecastssl.wdr.de/wdr/wdr4/live/mp3/128/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "de-p-dlf",
    "name": "Deutschlandfunk",
    "country": "Duitsland",
    "genre": "Nieuws · Verkeer · Info",
    "streamUrl": "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3",
    "frequencyNote": "MP3 128k · DE"
  },
  {
    "id": "dk-p-drp3",
    "name": "DR P3",
    "country": "Denemarken",
    "genre": "Pop · Hits · Rock",
    "streamUrl": "https://live-icy.dr.dk/A/A05H.mp3",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-p-drp4",
    "name": "DR P4 København",
    "country": "Denemarken",
    "genre": "Nieuws · Pop · Verkeer",
    "streamUrl": "https://live-icy.dr.dk/A/A08H.mp3",
    "frequencyNote": "MP3 192k · DK"
  },
  {
    "id": "dk-p-soft",
    "name": "Radio Soft",
    "country": "Denemarken",
    "genre": "Pop · Soft Hits",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/radiosoft_dk_mp3",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "dk-p-myrock",
    "name": "myROCK (DK)",
    "country": "Denemarken",
    "genre": "Hard Rock · Metal · Rock",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/myrock_dk_mp3",
    "frequencyNote": "MP3 128k · DK"
  },
  {
    "id": "se-p-sr3",
    "name": "Sveriges Radio P3",
    "country": "Zweden",
    "genre": "Pop · Hits · Nieuws",
    "streamUrl": "https://edge1.sr.se/p3-aac-320",
    "frequencyNote": "AAC 320k · SE"
  },
  {
    "id": "se-p-rix",
    "name": "RIX FM 106,7",
    "country": "Zweden",
    "genre": "Hits · Pop · Top 40",
    "streamUrl": "https://fm01-ice.stream.khz.se/fm01_mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-p-mix",
    "name": "Mix Megapol",
    "country": "Zweden",
    "genre": "Pop · Hits · Radio",
    "streamUrl": "https://live-bauerse-fm.sharp-stream.com/mixmegapol_instream_se_mp3",
    "frequencyNote": "MP3 128k · SE"
  },
  {
    "id": "se-p-sr4",
    "name": "Sveriges Radio P4",
    "country": "Zweden",
    "genre": "Nieuws · Verkeer · Muziek",
    "streamUrl": "https://edge1.sr.se/p4sth-aac-320",
    "frequencyNote": "AAC 320k · SE"
  },
  {
    "id": "no-p-p4",
    "name": "P4 Norge",
    "country": "Noorwegen",
    "genre": "Pop · Hits · Nieuws",
    "streamUrl": "https://p4.p4groupaudio.com/P04_MH",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-p-nrk1",
    "name": "NRK P1",
    "country": "Noorwegen",
    "genre": "Nieuws · Verkeer · Muziek",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p1_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "no-p-nrk3",
    "name": "NRK P3",
    "country": "Noorwegen",
    "genre": "Pop · Hits · Alternative",
    "streamUrl": "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/p3_mp3_h",
    "frequencyNote": "MP3 192k · NO"
  },
  {
    "id": "se-x1-rbz8",
    "name": "Pirate Rock (SE)",
    "country": "Zweden",
    "genre": "Metal & Rock · hard rock · metal · rock",
    "streamUrl": "https://stream.piraterock.se:8100/webradio",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "de-x2-gwlf",
    "name": "ROCK ANTENNE Heavy Metal",
    "country": "Duitsland",
    "genre": "Metal & Rock · heavy metal · metal",
    "streamUrl": "https://stream.rockantenne.de/heavy-metal/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x3-kxj0",
    "name": "Rock Antenne Hard Rock",
    "country": "Duitsland",
    "genre": "Metal & Rock · hard rock · metal",
    "streamUrl": "https://stream.rockantenne.de/rock-antenne-hard-rock/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x4-jshu",
    "name": "Rock Antenne Gothic",
    "country": "Duitsland",
    "genre": "Metal & Rock · gothic · metal · rock",
    "streamUrl": "https://s3-webradio.rockantenne.de/gothic",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x5-y1v8",
    "name": "Rock Antenne 90er Rock",
    "country": "Duitsland",
    "genre": "90s rock · grunge",
    "streamUrl": "https://stream.rockantenne.de/90er-rock/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x6-mdiv",
    "name": "Rock Antenne Modern Rock",
    "country": "Duitsland",
    "genre": "modern rock · alt",
    "streamUrl": "https://s6-webradio.rockantenne.de/modern-rock/stream",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x7-ousq",
    "name": "Rock Antenne Bayern",
    "country": "Duitsland",
    "genre": "Metal & Rock · heavy metal · rock",
    "streamUrl": "https://stream.rockantenne.bayern/rockantenne-bayern/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "ww-x8-7aed",
    "name": "100 Greatest Heavy Metal",
    "country": "Wereldwijd Non-Stop",
    "genre": "Metal & Rock · heavy metal · classic metal",
    "streamUrl": "https://cast1.torontocast.com:4660/stream",
    "frequencyNote": "Live Stream · WW"
  },
  {
    "id": "ww-x9-mnm6",
    "name": "Exclusively Led Zeppelin",
    "country": "Wereldwijd Non-Stop",
    "genre": "hard rock · classic rock",
    "streamUrl": "https://streaming.exclusive.radio/er-app/ledzeppelinhits/icecast.audio",
    "frequencyNote": "Live Stream · WW"
  },
  {
    "id": "ww-x10-bos3",
    "name": "Exclusively Deep Purple",
    "country": "Wereldwijd Non-Stop",
    "genre": "Metal & Rock · hard rock · heavy metal",
    "streamUrl": "https://streaming.exclusive.radio/er/deeppurple/icecast.audio",
    "frequencyNote": "Live Stream · WW"
  },
  {
    "id": "de-x11-kk13",
    "name": "ROCK ANTENNE Punkrock",
    "country": "Duitsland",
    "genre": "Metal & Rock · punk · rock",
    "streamUrl": "https://stream.rockantenne.de/punkrock/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x12-5nt2",
    "name": "ROCK ANTENNE Alternative",
    "country": "Duitsland",
    "genre": "alternative · rock",
    "streamUrl": "https://stream.rockantenne.de/alternative/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x13-ieu3",
    "name": "ROCK ANTENNE Classic Perlen",
    "country": "Duitsland",
    "genre": "classic rock",
    "streamUrl": "https://stream.rockantenne.de/classic-perlen/stream/mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "nl-x16-tj6o",
    "name": "KINK 90s",
    "country": "Nederland",
    "genre": "90s · rock · grunge",
    "streamUrl": "https://29033.live.streamtheworld.com/KINK_90S_SC",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x17-3fax",
    "name": "KINK DNA Classics",
    "country": "Nederland",
    "genre": "indie · rock · classics",
    "streamUrl": "https://22613.live.streamtheworld.com/KINK_DNA.mp3",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x18-uggt",
    "name": "Radio 538 Non-Stop",
    "country": "Nederland",
    "genre": "hits · pop",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR09.mp3",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "dk-x21-un6f",
    "name": "DR P6 Beat",
    "country": "Denemarken",
    "genre": "indie · alternative · rock",
    "streamUrl": "https://live-icy.dr.dk/A/A29H.mp3",
    "frequencyNote": "Live Stream · DK"
  },
  {
    "id": "nl-x23-26vs",
    "name": "KINK 128k aac",
    "country": "Nederland",
    "genre": "alternative · alternative rock · indie · indie pop · indie",
    "streamUrl": "https://22613.live.streamtheworld.com/KINKAAC_SC",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x25-wq5v",
    "name": "ICE RADIO",
    "country": "Nederland",
    "genre": "rock",
    "streamUrl": "https://stream.iceradio.nl/iceradiohq?ver=30283",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x26-cqdh",
    "name": "Baars Classic Rock",
    "country": "Nederland",
    "genre": "classic rock",
    "streamUrl": "https://stream.iceradio.nl/baarsclassicrock",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x27-752t",
    "name": "Backyard AM 1116 kHz - Zaandijk, Nederland",
    "country": "Nederland",
    "genre": "classic rock",
    "streamUrl": "https://cast4.asurahosting.com/proxy/marco12/HQ",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x28-qa7q",
    "name": "Booty Bay Pirate Radio",
    "country": "Nederland",
    "genre": "Metal & Rock · country · electronic · fantasy · folk metal · hip hop · live",
    "streamUrl": "https://radio.octowow.st/listen/booty_bay_pirate_radio/radio.mp3",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x29-pbhs",
    "name": "Classics Radio",
    "country": "Nederland",
    "genre": "dance · pop · rock",
    "streamUrl": "https://icy.cloudrad.io/03412573",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x30-47r8",
    "name": "CreatorPlaza Radio",
    "country": "Nederland",
    "genre": "country music · other · rock",
    "streamUrl": "https://stream.creatorplaza.nl/main/",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x31-lnxd",
    "name": "Fresh Wave",
    "country": "Nederland",
    "genre": "70s · 80s · aor · classic hits · soft rock · west coast · yach",
    "streamUrl": "https://start.radio/freshwave",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x32-9xh4",
    "name": "Infinity",
    "country": "Nederland",
    "genre": "disco · funk · happy hardcore · hits · house · pop · r&b · rnb · r",
    "streamUrl": "https://cp.streampanel.nl/stream/infinity",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x33-h2rj",
    "name": "ISKC Old Men's Rock",
    "country": "Nederland",
    "genre": "classic rock · oldies · rock",
    "streamUrl": "https://443-1.autopo.st/79/OldMenRock",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x34-va0a",
    "name": "ISKC Only Live",
    "country": "Nederland",
    "genre": "hard rock · rock",
    "streamUrl": "https://mediaserv68.live-streams.nl:18012/OnlyLive",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x35-2525",
    "name": "ISKC Rock Radio RPO (Recent Prog Only)",
    "country": "Nederland",
    "genre": "neo-progressive rock · progressive rock",
    "streamUrl": "https://443-1.autopo.st/79/RockRadio2",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x36-mes8",
    "name": "Javier & Amis – Radio",
    "country": "Nederland",
    "genre": "aboriginal music · alternative · blues · electronic · inde",
    "streamUrl": "https://a1.my-control-panel.com/listen/javier__amis_radio/radio.mp3",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x37-8514",
    "name": "NU Radio",
    "country": "Nederland",
    "genre": "local news · news · pop · rock",
    "streamUrl": "https://a7.asurahosting.com:7550/radio.mp3",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x38-eyzz",
    "name": "Sky Radio Hits",
    "country": "Nederland",
    "genre": "hits",
    "streamUrl": "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR01.mp3?dist=skyradio_web&ttag=talpa_consent:0&gdpr=1&gdpr_consent=BO2svb6O2svb6ADABANLDTAAAAAxKAAA",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x39-qlz3",
    "name": "Sjeffm",
    "country": "Nederland",
    "genre": "classic hits 60s 70a 80s",
    "streamUrl": "https://caster05.streampakket.com/proxy/8112/stream",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x40-pvcb",
    "name": "Pinguin Blues",
    "country": "Nederland",
    "genre": "blues · blues rock · pinguin radio",
    "streamUrl": "https://samcloud.spacial.com/api/listen?sid=93462&m=sc&rid=168006",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x41-dbpj",
    "name": "Pure Lounge Radio FLAC",
    "country": "Nederland",
    "genre": "1970s · 1980s · 70s · 80s · disco · funk · luxury jazz · soul",
    "streamUrl": "https://mscp4.live-streams.nl:8142/lounge.ogg",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x42-ajlq",
    "name": "Golden Oldies Radio",
    "country": "Nederland",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://sonic.magicdragon.nl/8034/stream",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x43-3wyy",
    "name": "Slow Radio Gold",
    "country": "Nederland",
    "genre": "slow",
    "streamUrl": "https://stream11.slowradio.com/",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x44-lw1l",
    "name": "PerfectMoods – 24/7 Quality Lounge",
    "country": "Nederland",
    "genre": "chillout · lounge · smooth jazz",
    "streamUrl": "https://www.radioking.com/play/perfectmoods/104227",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "nl-x45-otxk",
    "name": "SoulRadio",
    "country": "Nederland",
    "genre": "soul",
    "streamUrl": "https://22613.live.streamtheworld.com/SOULRADIOAAC_SC",
    "frequencyNote": "Live Stream · NL"
  },
  {
    "id": "de-x46-lh3n",
    "name": "Star FM - Festival Radio",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://stream.starfm.de/festival/mp3-192/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x47-c7v6",
    "name": "Star FM - New Metal",
    "country": "Duitsland",
    "genre": "Metal & Hard Rock",
    "streamUrl": "https://stream.starfm.de/newmetal/mp3-192/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x48-u3zl",
    "name": "Star FM - New Rock",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://stream.starfm.de/newrock/mp3-192/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x49-hd2a",
    "name": "Star FM - Rock Ballads",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://stream.starfm.de/ballads/mp3-192/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x50-jj5i",
    "name": "STAR FM Blues Rock",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://stream.starfm.de/blues/mp3-192/radiode",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x51-evrz",
    "name": "Star Fm From Hell",
    "country": "Duitsland",
    "genre": "Metal & Hard Rock",
    "streamUrl": "https://stream.starfm.de/fromhell/mp3-192/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x52-f2dt",
    "name": "Star FM Hardrock",
    "country": "Duitsland",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://stream.starfm.de/hardrock/mp3-192/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x53-8982",
    "name": "Star FM Maximum Rock | Country Rock",
    "country": "Duitsland",
    "genre": "country rock",
    "streamUrl": "https://stream.starfm.de/country/aac-64/iradio",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x54-cpm1",
    "name": "- 0 N - Heavy Metal on Radio",
    "country": "Duitsland",
    "genre": "Metal & Rock · hard rock · hevy metal · metal · rock",
    "streamUrl": "https://0n-heavymetal.radionetz.de/0n-heavymetal.mp3",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x55-u9hv",
    "name": "Best of Rock FM - Metal",
    "country": "Duitsland",
    "genre": "Metal & Rock · best · metal",
    "streamUrl": "https://bestofrockfm.stream.vip/metal/mp3-256",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x56-f8da",
    "name": "Best of Rock FM - Metallica",
    "country": "Duitsland",
    "genre": "Metal & Rock · best · metallica",
    "streamUrl": "https://radio21.streamabc.net/radio21-singersongwriter-mp3-192-5376445",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x57-yoql",
    "name": "Best Of Rock.FM Metallica (mp3-256)",
    "country": "Duitsland",
    "genre": "Metal & Rock · thrash metal",
    "streamUrl": "https://bestofrockfm.stream.vip/metallica/mp3-256/bestofrock.fm/",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x58-m5ik",
    "name": "BOB Hair Metal",
    "country": "Duitsland",
    "genre": "Metal & Rock · 80s rock · 90s rock · glam rock · hair metal · sunset stri",
    "streamUrl": "https://streams.radiobob.de/hairmetal/mp3-192/",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x59-gfe9",
    "name": "Christian Metal Rock",
    "country": "Duitsland",
    "genre": "Metal & Rock · de · germany · western-europe",
    "streamUrl": "https://christianmetalrock.stream.laut.fm/christian_metal_rock",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x60-qwkg",
    "name": "delta radio HARD ROCK & HEAVY METAL",
    "country": "Duitsland",
    "genre": "Metal & Hard Rock",
    "streamUrl": "https://deltaradio.streamabc.net/regc-deltahardheavy-mp3-128-4714362?sABC=6o1oq051%230%23nq59s62359o2nr38nsp8150610pq18p9%23fgernzf.qrygnenqvb.qr&aw_0_1st.playerid=streams.deltaradio.de&amsparams=playerid:streams.deltaradio.de;skey:1796984913",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x61-3gqe",
    "name": "Delta Radio Rock und Heavy Metal",
    "country": "Duitsland",
    "genre": "Metal & Hard Rock",
    "streamUrl": "https://deltaradio.streamabc.net/regc-deltahardheavy-aacplus-64-4332345?sABC=6o1p58pq%230%23nq59s62359o2nr38nsp8150610pq18p9%23fgernzf.qrygnenqvb.qr&aw_0_1st.playerid=streams.deltaradio.de&amsparams=playerid:streams.deltaradio.de;skey:1797019853",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x62-1dmx",
    "name": "DrGnu - Metal 2",
    "country": "Duitsland",
    "genre": "Metal & Rock · 1990s · 20th century · ac/dc · acdc · alternative · anthrax ·",
    "streamUrl": "https://fluxfm.streamabc.net/flx-metalfm-mp3-320-9154971?sABC=6202r2p8%230%23sorr1p583723p06268o324o2ps5n399q%23fgernzf.syhksz.qr&amsparams=playerid:streams.fluxfm.de;skey:1644356296",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "de-x63-so9x",
    "name": "LAGERFEUERMETAL",
    "country": "Duitsland",
    "genre": "Metal & Rock · hard rock · heavy metal · power metal",
    "streamUrl": "https://lagerfeuermetal.stream.laut.fm/lagerfeuermetal",
    "frequencyNote": "Live Stream · DE"
  },
  {
    "id": "no-x64-e0sg",
    "name": "P12 Hitmix (MP3 128k)",
    "country": "Noorwegen",
    "genre": "hits · p4 · pop · top 40",
    "streamUrl": "https://nrj.p4groupaudio.com/NRJ_MM",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x65-b0hq",
    "name": "P6 Rock (MP3 128k)",
    "country": "Noorwegen",
    "genre": "classic rock · p4 · rock",
    "streamUrl": "https://p6.p4groupaudio.com/P06_MM",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x66-mdo6",
    "name": "P8 Pop (MP3 128k)",
    "country": "Noorwegen",
    "genre": "80s · 90s · classic hits · oldies · p4",
    "streamUrl": "https://p8.p4groupaudio.com/P08_MM",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x67-bxhz",
    "name": "P10 Country (AAC HQ)",
    "country": "Noorwegen",
    "genre": "p4 · country",
    "streamUrl": "https://p10.p4groupaudio.com/P10_AH",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x68-2xvu",
    "name": "P24-7 Mix",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://live-bauerno.sharp-stream.com/p247mix_no_mp3",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x69-u6nz",
    "name": "P9 Retro (MP3 128k)",
    "country": "Noorwegen",
    "genre": "60s · 70s · 80s · p4 · retro",
    "streamUrl": "https://p9.p4groupaudio.com/P09_MH",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x70-fj2u",
    "name": "P12 Hitmix (AAC HQ)",
    "country": "Noorwegen",
    "genre": "hits · p4 · pop · top 40",
    "streamUrl": "https://nrj.p4groupaudio.com/NRJ_AH",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x71-asi8",
    "name": "P11 Dance (AAC HQ)",
    "country": "Noorwegen",
    "genre": "dance · p4",
    "streamUrl": "https://p11.p4groupaudio.com/P11_AH",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "no-x72-hnbo",
    "name": "P24-7 Kos",
    "country": "Noorwegen",
    "genre": "pop music",
    "streamUrl": "https://live-bauerno.sharp-stream.com/p247kos_no_hq?direct=true",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "fr-x73-7o2i",
    "name": "Hotmix Hard Rock",
    "country": "Wereldwijd Non-Stop",
    "genre": "Metal & Rock · classic hard rock · hard rock · hard rock heavy metal ·",
    "streamUrl": "https://streaming.hotmixradio.com/hotmix-hard-rock-en-mp3?provider=radiobrowser",
    "frequencyNote": "Live Stream · FR"
  },
  {
    "id": "fr-x74-3qx9",
    "name": "Hotmix Metal",
    "country": "Wereldwijd Non-Stop",
    "genre": "Metal & Rock · black metal · death metal · heavy metal · metal · metalcor",
    "streamUrl": "https://streaming.hotmixradio.com/hotmix-metal-en-mp3?provider=radiobrowser",
    "frequencyNote": "Live Stream · FR"
  },
  {
    "id": "fr-x75-0j5m",
    "name": "Long Tracks Radio",
    "country": "Wereldwijd Non-Stop",
    "genre": "Metal & Rock · disco · live · metal · pop · rock",
    "streamUrl": "https://n0d.radiojar.com/z21997mep5nwv?rj-ttl=5&rj-tok=AAABohO2E8cAKU1JAHW_J9G9HQ",
    "frequencyNote": "Live Stream · FR"
  },
  {
    "id": "fr-x76-6mwg",
    "name": "OUI FM GARAGE",
    "country": "Wereldwijd Non-Stop",
    "genre": "garage · rock",
    "streamUrl": "https://ouifmgaragerock.ice.infomaniak.ch/ouifmgaragerock-128.mp3",
    "frequencyNote": "Live Stream · FR"
  },
  {
    "id": "us-x77-8oaz",
    "name": "ROCK FM Classic Rock",
    "country": "Wereldwijd Non-Stop",
    "genre": "Metal & Rock · hard rock · metal · rock",
    "streamUrl": "https://audiotainment-sw.streamabc.net/atsw-classicrock-mp3-128-2538548?",
    "frequencyNote": "Live Stream · US"
  },
  {
    "id": "se-x78-lkb1",
    "name": "Bandit Metal",
    "country": "Zweden",
    "genre": "Metal & Rock · death metal · hard rock · metal",
    "streamUrl": "https://wr03-ice.stream.khz.se/wr03_mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x79-m2a4",
    "name": "Bandit Ballads",
    "country": "Zweden",
    "genre": "ballads · rock",
    "streamUrl": "https://wr21-ice.stream.khz.se/wr21_aac",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x80-fejq",
    "name": "Bandit Classic Rock",
    "country": "Zweden",
    "genre": "classic rock",
    "streamUrl": "https://wr11-ice.stream.khz.se/wr11_mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x81-10to",
    "name": "Radio 94,3",
    "country": "Zweden",
    "genre": "country · dansband · easy listening · pop · rock",
    "streamUrl": "https://stream.radio943.se/stream",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x82-ky7u",
    "name": "Rockklassiker 106,7",
    "country": "Zweden",
    "genre": "classic rock · rock",
    "streamUrl": "https://live-bauerse-fm.sharp-stream.com/rockklassiker_instream_se_mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x83-jrj3",
    "name": "Bandit ÍRock",
    "country": "Zweden",
    "genre": "rock",
    "streamUrl": "https://fm02-ice.stream.khz.se/fm02_mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x84-2dpf",
    "name": "Höganäs Närradio",
    "country": "Zweden",
    "genre": "1950s · 1960s · blues · classic rock · country · jazz · pop · religious",
    "streamUrl": "https://deb.patrikmalmgrenrask.se:10443/",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x85-93vo",
    "name": "Tjenamors Radio!",
    "country": "Zweden",
    "genre": "Metal & Rock · punk · reagge · rock · ska",
    "streamUrl": "https://radio.tjenamors.se/listen/tjenamors_radio/radio.mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x86-hu3i",
    "name": "Dagnys Jukebox",
    "country": "Zweden",
    "genre": "rock · rockabilly",
    "streamUrl": "https://stream.dagnysjukebox.se/dagny",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x87-g0iu",
    "name": "Radio Euvropa",
    "country": "Zweden",
    "genre": "europe · independent · indie · music · pop · rock",
    "streamUrl": "https://radio-euvropa.fablesh.com/radio.mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x88-elgk",
    "name": "Wolf FM",
    "country": "Zweden",
    "genre": "country · rockabilly",
    "streamUrl": "https://sstream.ueteknik.se/listen/wolffm/radio.mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x89-yg1g",
    "name": "Radio Faceit FM",
    "country": "Zweden",
    "genre": "rock",
    "streamUrl": "https://stream.zeno.fm/c6ufpty9w1ctv",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x90-rp0r",
    "name": "Guldkanalen 60-tal",
    "country": "Zweden",
    "genre": "rock",
    "streamUrl": "https://stream.dbmedia.se/gk60tal96",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x91-1ml1",
    "name": "Pain",
    "country": "Zweden",
    "genre": "discography · rock",
    "streamUrl": "https://stream.pcradio.ru/Pain-hi",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x94-f646",
    "name": "Sveriges Radio - P1",
    "country": "Zweden",
    "genre": "news · public radio · sveriges radio",
    "streamUrl": "https://live1.sr.se/p1-aac-320",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x96-9pkj",
    "name": "HitMix90's",
    "country": "Zweden",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://wr19-ice.stream.khz.se/wr19_mp3",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "se-x98-65r4",
    "name": "Sveriges Radio P2 flac",
    "country": "Zweden",
    "genre": "classical · folk · jazz",
    "streamUrl": "https://live1.sr.se/p2-flac",
    "frequencyNote": "Live Stream · SE"
  },
  {
    "id": "dk-x99-4a2o",
    "name": "Radio Soft - Københavns NR - Bispebjerg LR - Bella Chr",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/radiosoft_dk_tunein_mp3",
    "frequencyNote": "Live Stream · DK"
  },
  {
    "id": "dk-x100-6g6l",
    "name": "80's Hits",
    "country": "Denemarken",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://live-bauerdk.sharp-stream.com/DK_HQ_RP04.aac",
    "frequencyNote": "Live Stream · DK"
  },
  {
    "id": "dk-x101-yg84",
    "name": "Historyradio.org low bandwidth",
    "country": "Denemarken",
    "genre": "culture · educational · history · literature · old time radio · talk · t",
    "streamUrl": "https://cast1.asurahosting.com/proxy/historyr/stream.mp3",
    "frequencyNote": "Live Stream · DK"
  },
  {
    "id": "dk-x102-8jbb",
    "name": "DR P4  Midt & Vest",
    "country": "Denemarken",
    "genre": "adult contemporary",
    "streamUrl": "https://live-icy.dr.dk/A/A09L.mp3",
    "frequencyNote": "Live Stream · DK"
  },
  {
    "id": "no-x103-ve8t",
    "name": "NRK Trøndelag",
    "country": "Noorwegen",
    "genre": "Non-stop Muziek & Rock",
    "streamUrl": "https://lyd.nrk.no/icecast/mp3/high/s0w7hwn47m/p1_dk5",
    "frequencyNote": "Live Stream · NO"
  },
  {
    "id": "be-x104-n8cy",
    "name": "Equinoxe, La Radio Découverte",
    "country": "België",
    "genre": "country · jazz · rock · talk",
    "streamUrl": "https://stream.equinoxenamur.be/Equinoxe.mp3",
    "frequencyNote": "Live Stream · BE"
  },
  {
    "id": "de-x105-ocgu",
    "name": "- 0 N - Rock on Radio",
    "country": "Duitsland",
    "genre": "Metal & Rock · alternative · classic rock · hard rock · metal · rock · soft rock",
    "streamUrl": "https://0n-rock.radionetz.de/0n-rock.aac",
    "frequencyNote": "Live Stream · DE"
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
    "id": "nl-c0357737",
    "name": "Qmusic",
    "country": "Nederland",
    "genre": "##browserfriendly · mix",
    "streamUrl": "https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_nl_live.mp3",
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
    "id": "be-b32784aa",
    "name": "NRJ Belgique",
    "country": "België",
    "genre": "contemporary hits radio · dance",
    "streamUrl": "https://stream.rcs.revma.com/xh00fwuptg0uv",
    "frequencyNote": "AAC 128k · BE"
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
    "id": "no-cbc70a3c",
    "name": "P6 Rock",
    "country": "Noorwegen",
    "genre": "no · norway",
    "streamUrl": "https://p6.p4groupaudio.com/P06_MH",
    "frequencyNote": "MP3 192k · NO"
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
  {
    id: 'nonstop-top40-pop-groove',
    kind: 'music',
    title: 'Non-Stop Pop & Dance Groove',
    subtitle: 'Opgewekte pop-akkoorden, synth-plucks en moderne beat (122 BPM)',
    bpm: 122,
    chords: [
      [261.63, 329.63, 392.0], // C
      [196.0, 246.94, 293.66], // G
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
    ],
    bassNotes: [65.41, 98.0, 55.0, 87.31],
    leadScale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
    waveform: 'triangle',
    noiseLevel: 0.01,
    noiseFilterHz: 1000,
    kickLevel: 0.36,
    hatLevel: 0.11,
  },
  {
    id: 'nonstop-euro-trance',
    kind: 'music',
    title: 'Non-Stop Eurodance & Trance 90s',
    subtitle: 'Snelle energieke arpeggio-melodie voor nachtritten op de snelweg',
    bpm: 134,
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [196.0, 246.94, 293.66], // G
      [164.81, 196.0, 246.94], // Em
    ],
    bassNotes: [55.0, 87.31, 98.0, 82.41],
    leadScale: [440.0, 523.25, 587.33, 659.25, 783.99, 880.0],
    waveform: 'sawtooth',
    noiseLevel: 0.014,
    noiseFilterHz: 1400,
    kickLevel: 0.4,
    hatLevel: 0.12,
  },
  {
    id: 'nonstop-heavy-metal',
    kind: 'music',
    title: 'Non-Stop Heavy Metal & Double Bass',
    subtitle: 'Strakke powerchord-riffs en opzwepende beat (138 BPM)',
    bpm: 138,
    chords: [
      [146.83, 220.0, 293.66], // D5
      [130.81, 196.0, 261.63], // C5
      [116.54, 174.61, 233.08], // Bb5
      [110.0, 164.81, 220.0],  // A5
    ],
    bassNotes: [73.42, 65.41, 58.27, 55.0],
    leadScale: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33],
    waveform: 'sawtooth',
    noiseLevel: 0.02,
    noiseFilterHz: 1500,
    kickLevel: 0.42,
    hatLevel: 0.12,
  },
  {
    id: 'nonstop-reggae-chill',
    kind: 'music',
    title: 'Non-Stop Reggae & Dub Cabine',
    subtitle: 'Relaxte off-beat akkoorden en warme diepe baslijn',
    bpm: 88,
    chords: [
      [196.0, 233.08, 293.66], // Gm
      [174.61, 220.0, 261.63], // F
      [155.56, 196.0, 233.08], // Eb
      [146.83, 174.61, 220.0], // Dm
    ],
    bassNotes: [98.0, 87.31, 77.78, 73.42],
    leadScale: [293.66, 349.23, 392.0, 466.16, 523.25, 587.33],
    waveform: 'triangle',
    noiseLevel: 0.012,
    noiseFilterHz: 650,
    kickLevel: 0.25,
    hatLevel: 0.07,
  },
  {
    id: 'nonstop-blues-highway',
    kind: 'music',
    title: 'Non-Stop 12-Bar Blues Highway',
    subtitle: 'Klassieke Amerikaanse trucker-bluesprogressie voor lange afstanden',
    bpm: 96,
    chords: [
      [110.0, 138.59, 164.81, 196.0], // A7
      [146.83, 185.0, 220.0, 261.63], // D7
      [110.0, 138.59, 164.81, 196.0], // A7
      [164.81, 207.65, 246.94, 293.66], // E7
    ],
    bassNotes: [55.0, 73.42, 55.0, 82.41],
    leadScale: [220.0, 261.63, 293.66, 311.13, 329.63, 392.0, 440.0],
    waveform: 'triangle',
    noiseLevel: 0.01,
    noiseFilterHz: 750,
    kickLevel: 0.24,
    hatLevel: 0.08,
  },
  {
    id: 'nonstop-tunnel-focus',
    kind: 'music',
    title: 'Non-Stop Diepe Focus & Tunnel Ambient',
    subtitle: 'Zwevende rustige harmonieën zonder druk slagwerk',
    bpm: 68,
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [130.81, 196.0, 246.94, 293.66], // Cmaj9
      [116.54, 174.61, 220.0, 261.63], // Bbmaj7
      [110.0, 164.81, 196.0, 261.63],  // Am7
    ],
    bassNotes: [73.42, 65.41, 58.27, 55.0],
    leadScale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
    waveform: 'sine',
    noiseLevel: 0.025,
    noiseFilterHz: 480,
    kickLevel: 0,
    hatLevel: 0,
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
