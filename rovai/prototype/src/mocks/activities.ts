import type { Activity, Interest } from "@/lib/types";
import { PHOTOS } from "./photos";

// ~12 activities each for Santorini and London, ~6 for the others (PROTOTYPE_SPEC §4).
// A photo is attached only where one of the verified destination placeholders really shows the activity
// (Oia for the Oia sunset, the tram for Tram 28…). The rest show a category mat on the swipe card instead of
// a photo of somewhere else. Per-activity photography waits for Paz's photos or licensing (BRAND §9).
type Row = [
  id: string, title: string, area: string, category: Interest, durationMin: number,
  opens: string, closes: string, price: Activity["priceHint"], coords: [number, number], blurb: string,
];

type Photo = [src: string, alt: string];

function build(destinationId: string, photos: Record<string, Photo>, rows: Row[]): Activity[] {
  return rows.map(([id, title, area, category, durationMin, opens, closes, priceHint, coords, blurb]) => ({
    id: `${destinationId}-${id}`,
    destinationId,
    title,
    area,
    category,
    durationMin,
    opens,
    closes,
    priceHint,
    coords,
    blurb,
    photo: photos[id]?.[0],
    photoAlt: photos[id]?.[1],
  }));
}

const santorini = build("santorini", {
  "oia-sunset": [PHOTOS.santorini, "White houses stacked on the cliffs of Oia"],
  "fira-skala": [PHOTOS.santoriniDomes, "Blue domes above the caldera on the cliff path"],
}, [
  ["oia-sunset", "Sunset in Oia", "Oia", "nature", 90, "18:30", "21:30", "$", [0.22, 0.12], "Find a spot on the castle ruins an hour early. The light turns the white houses gold."],
  ["caldera-sail", "Caldera sailing tour", "Ammoudi Bay", "adventure", 300, "09:00", "16:00", "$$$", [0.16, 0.16], "A catamaran around the volcano, the hot springs and Red Beach, with lunch on board."],
  ["akrotiri", "Akrotiri excavations", "Akrotiri", "history", 120, "08:00", "15:00", "$", [0.3, 0.86], "A Bronze Age town preserved under volcanic ash, covered by a quiet modern roof."],
  ["wine-tasting", "Wine tasting at Santo", "Pyrgos", "food", 120, "11:00", "20:00", "$$", [0.44, 0.62], "Assyrtiko and Vinsanto on a terrace over the caldera."],
  ["fira-skala", "Fira to Imerovigli walk", "Fira", "nature", 90, "07:00", "19:00", "$", [0.4, 0.4], "The cliff path between the two villages, with the caldera on one side the whole way."],
  ["red-beach", "Red Beach", "Akrotiri", "beaches", 120, "09:00", "18:00", "$", [0.26, 0.9], "Red and black cliffs over a small beach. Go early, before the boats arrive."],
  ["pyrgos-village", "Pyrgos village", "Pyrgos", "culture", 90, "09:00", "20:00", "$", [0.46, 0.6], "A quiet hill village of lanes, chapels and a small Venetian castle."],
  ["prehistoric-museum", "Museum of Prehistoric Thera", "Fira", "history", 75, "08:30", "15:30", "$", [0.42, 0.44], "The frescoes and pottery found at Akrotiri, in a small, cool museum."],
  ["perissa", "Perissa black sand beach", "Perissa", "beaches", 180, "09:00", "19:00", "$", [0.72, 0.8], "A long black-sand beach with calm water and tavernas behind it."],
  ["cooking-class", "Greek cooking class", "Megalochori", "food", 180, "10:00", "14:00", "$$", [0.38, 0.68], "Cook fava, tomato fritters and fish with a local family, then eat together."],
  ["hot-springs", "Volcano and hot springs", "Nea Kameni", "adventure", 210, "10:00", "17:00", "$$", [0.12, 0.42], "Walk the crater of the young volcano and swim in the warm springs."],
  ["dinner-ammoudi", "Fish dinner in Ammoudi Bay", "Ammoudi Bay", "food", 120, "19:00", "23:00", "$$$", [0.15, 0.13], "Grilled fish at the water's edge, down the steps from Oia."],
]);

const london = build("london", {
  westminster: [PHOTOS.london, "The Houses of Parliament and Westminster Bridge at sunset"],
  greenwich: [PHOTOS.londonThames, "The Thames winding through London from above"],
}, [
  ["british-museum", "British Museum", "Bloomsbury", "history", 180, "10:00", "17:00", "$", [0.5, 0.32], "Two million years of history under one roof. Pick three rooms and leave the rest."],
  ["borough-market", "Borough Market", "South Bank", "food", 90, "10:00", "17:00", "$$", [0.6, 0.52], "London's oldest food market. Go hungry, before noon."],
  ["tate-modern", "Tate Modern", "South Bank", "art", 150, "10:00", "18:00", "$", [0.55, 0.5], "Modern art in a former power station, with a free view from the tenth floor."],
  ["westminster", "Westminster walk", "Westminster", "history", 120, "09:00", "18:00", "$", [0.44, 0.58], "Parliament, the Abbey and the river, on foot."],
  ["covent-garden", "Covent Garden", "Covent Garden", "shopping", 90, "10:00", "20:00", "$$", [0.48, 0.42], "Market halls, street performers and small shops."],
  ["west-end-show", "A West End show", "Covent Garden", "culture", 180, "19:00", "22:30", "$$$", [0.47, 0.41], "A musical or a play in one of the old theatres around Covent Garden."],
  ["hyde-park", "Hyde Park by bike", "Kensington", "nature", 120, "07:00", "20:00", "$", [0.28, 0.48], "Ride the paths around the Serpentine on a city bike."],
  ["va-museum", "V&A Museum", "Kensington", "art", 150, "10:00", "17:45", "$", [0.26, 0.56], "Design, fashion and craft across five centuries."],
  ["shoreditch", "Shoreditch street art", "Shoreditch", "art", 120, "10:00", "18:00", "$", [0.7, 0.28], "Murals, markets and coffee in East London."],
  ["greenwich", "Greenwich by river boat", "Greenwich", "history", 240, "10:00", "17:00", "$$", [0.88, 0.7], "Take the boat downriver to the observatory and the meridian line."],
  ["afternoon-tea", "Afternoon tea", "Mayfair", "food", 105, "14:00", "18:00", "$$$", [0.36, 0.44], "Sandwiches, scones and tea in a hotel salon."],
  ["pub-evening", "An evening in an old pub", "Southwark", "nightlife", 120, "18:00", "23:00", "$$", [0.62, 0.55], "A riverside pub that has poured pints since the 1600s."],
]);

const lisbon = build("lisbon", { "tram-28": [PHOTOS.lisbon, "A yellow tram on a Lisbon street"] }, [
  ["tram-28", "Tram 28 through Alfama", "Alfama", "culture", 60, "08:00", "20:00", "$", [0.62, 0.42], "The old tram rattles up through the narrowest streets in the city."],
  ["belem", "Belém tower and pastries", "Belém", "history", 180, "10:00", "17:30", "$", [0.12, 0.7], "The tower, the monastery and the original pastéis de nata."],
  ["fado", "Fado evening", "Alfama", "nightlife", 150, "20:00", "23:30", "$$", [0.64, 0.46], "Dinner and fado in a small house with a dozen tables."],
  ["lx-factory", "LX Factory", "Alcântara", "shopping", 120, "10:00", "20:00", "$", [0.26, 0.64], "Bookshops and studios in an old textile complex."],
  ["miradouro", "Miradouro da Senhora do Monte", "Graça", "nature", 45, "07:00", "21:00", "$", [0.6, 0.32], "The highest viewpoint in the city, best at sunset."],
  ["time-out-market", "Time Out Market", "Cais do Sodré", "food", 90, "10:00", "23:00", "$$", [0.44, 0.6], "Stalls from the city's best kitchens in one hall."],
]);

const kyoto = build("kyoto", {
  kiyomizu: [PHOTOS.kyotoDusk, "A pagoda above the Higashiyama hillside at dusk"],
  "gion-evening": [PHOTOS.kyoto, "A quiet stone street of wooden houses in Kyoto"],
}, [
  ["fushimi-inari", "Fushimi Inari at dawn", "Fushimi", "culture", 150, "06:00", "18:00", "$", [0.52, 0.9], "Thousands of vermilion gates up the mountain. Start early to walk them alone."],
  ["arashiyama", "Arashiyama bamboo grove", "Arashiyama", "nature", 120, "07:00", "17:00", "$", [0.08, 0.42], "A path through tall bamboo, then the river and the monkey park."],
  ["kiyomizu", "Kiyomizu-dera", "Higashiyama", "history", 90, "06:00", "18:00", "$", [0.66, 0.56], "The wooden stage over the hillside, then the old streets downhill."],
  ["nishiki", "Nishiki Market", "Downtown", "food", 90, "10:00", "17:00", "$$", [0.48, 0.44], "A narrow covered market of pickles, tofu and knives."],
  ["tea-ceremony", "Tea ceremony", "Gion", "culture", 60, "10:00", "17:00", "$$", [0.6, 0.46], "A short, quiet ceremony in a machiya townhouse."],
  ["gion-evening", "Evening walk in Gion", "Gion", "nightlife", 90, "18:00", "22:00", "$", [0.6, 0.44], "Lanterns, wooden teahouses and the Shirakawa canal."],
]);

const mexicoCity = build("mexico-city", { centro: [PHOTOS.mexicoCity, "The cathedral on the Zócalo in Mexico City"] }, [
  ["anthropology", "National Museum of Anthropology", "Chapultepec", "history", 180, "09:00", "18:00", "$", [0.22, 0.5], "The Aztec sun stone and the best of ancient Mexico."],
  ["frida", "Frida Kahlo Museum", "Coyoacán", "art", 90, "10:00", "18:00", "$$", [0.5, 0.88], "The Blue House where she lived and worked. Book ahead."],
  ["centro", "Centro Histórico walk", "Centro", "history", 150, "09:00", "19:00", "$", [0.66, 0.36], "The Zócalo, the cathedral and the Templo Mayor ruins."],
  ["roma-tacos", "Taco walk in Roma", "Roma Norte", "food", 150, "18:00", "22:00", "$$", [0.44, 0.56], "Five stands and a mezcal bar with a local guide."],
  ["xochimilco", "Xochimilco canals", "Xochimilco", "culture", 180, "09:00", "18:00", "$$", [0.7, 0.96], "Painted boats along the old canals, with music on board."],
  ["chapultepec", "Chapultepec Castle", "Chapultepec", "nature", 120, "09:00", "17:00", "$", [0.24, 0.46], "A hilltop castle in the city's biggest park."],
]);

const cartagena = build("cartagena", {
  "walled-city": [PHOTOS.cartagenaBalconies, "Colonial balconies with flowers in the Walled City"],
  getsemani: [PHOTOS.cartagena, "A colorful street in Cartagena"],
}, [
  ["walled-city", "Walled City walk", "Walled City", "history", 150, "08:00", "18:00", "$", [0.4, 0.36], "Plazas, balconies and churches inside the old walls."],
  ["getsemani", "Getsemaní street art", "Getsemaní", "art", 90, "16:00", "21:00", "$", [0.48, 0.5], "Murals and small plazas that come alive in the evening."],
  ["rosario", "Islas del Rosario", "Islas del Rosario", "beaches", 420, "08:00", "16:00", "$$$", [0.1, 0.92], "A boat day to clear water and coral islands."],
  ["san-felipe", "San Felipe Castle", "San Lázaro", "history", 90, "08:00", "18:00", "$", [0.62, 0.46], "The largest Spanish fort in the Americas, with tunnels to explore."],
  ["cevicheria", "Ceviche dinner", "Walled City", "food", 120, "18:00", "23:00", "$$", [0.38, 0.32], "Coconut ceviche and seafood stews in a busy local spot."],
  ["walls-sunset", "Sunset on the walls", "Walled City", "nature", 60, "17:30", "19:00", "$", [0.32, 0.3], "Walk the old city walls as the sun drops into the Caribbean."],
]);

export const ACTIVITIES: Activity[] = [...santorini, ...london, ...lisbon, ...kyoto, ...mexicoCity, ...cartagena];

export const activitiesFor = (destinationId: string) =>
  ACTIVITIES.filter((a) => a.destinationId === destinationId);

export const activityById = (id: string) => ACTIVITIES.find((a) => a.id === id);
