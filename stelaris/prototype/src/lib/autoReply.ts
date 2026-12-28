// Automatic replies in the demo chats (M3, M4). Rules on the words of the message: nothing understands it and nobody
// reads it, so a reply never promises an action, a time or a person. It only says what would help and never
// repeats an earlier reply while there is another one left.
export type ReplyTopic = "cancel" | "hotel" | "flight" | "car" | "dates" | "budget" | "food" | "documents" | "children" | "thanks" | "greeting" | "other";

// Order matters: the first match wins. English and Spanish, because travelers write in both.
const RULES: [ReplyTopic, RegExp][] = [
  ["cancel", /\b(cancel\w*|refund\w*|reembols\w*)/i],
  ["documents", /\b(passports?|visas?|documents?|insurance|pasaportes?|documentos?|seguro)\b/i],
  ["hotel", /\b(hotels?|rooms?|suites?|breakfast|check-?in|hotel(es)?|habitaci[oó]n\w*|desayuno)\b/i],
  ["flight", /\b(flights?|fly|flying|airlines?|airport|seats?|layovers?|nonstop|vuelos?|aeropuerto|asientos?|escala)\b/i],
  ["car", /\b(cars?|suv|driver|transfers?|pick-?up|taxi|uber|bikes?|carro|coche|auto|chofer|traslado|bicis?)\b/i],
  ["children", /\b(kids?|child(ren)?|bab(y|ies)|son|daughter|ni[nñ][oa]s?|hij[oa]s?|beb[eé])\b/i],
  ["food", /\b(restaurants?|dinner|lunch|food|eat|vegetarian|vegan|allerg\w*|restaurantes?|cena|comida|comer|vegetarian[oa]|vegan[oa]|al[eé]rgi\w*)\b/i],
  ["dates", /\b(dates?|days?|earlier|longer|shorter|postpone|reschedule|fechas?|d[ií]as?|aplazar)\b/i],
  ["budget", /\b(how much|price|prices|cost|costs|budget|cheap\w*|expensive|precios?|cu[aá]nto|presupuesto|barat[oa]s?|car[oa]s)\b/i],
  ["thanks", /\b(thanks|thank you|perfect|great|gracias|perfecto|genial)\b/i],
  ["greeting", /^\s*(hi|hello|hey|good (morning|afternoon|evening)|hola|buen[oa]s)\b/i],
];

export const topicOf = (body: string): ReplyTopic => RULES.find(([, re]) => re.test(body))?.[0] ?? "other";

const REPLIES: Record<Exclude<ReplyTopic, "other">, string[]> = {
  cancel: ["This looks like a cancellation. Say which booking it is and check its cancellation terms before you decide.", "To cancel, name each booking you no longer want. The terms are on the option you approved."],
  documents: ["This looks like it's about documents. Say whose document it is and when it expires.", "For a document question, include the country that issued it and your travel dates. Don't send document numbers in the chat."],
  hotel: ["This looks like it's about the hotel. The area, the price per night and what you can't do without help the most.", "For the hotel, add how many beds you need and anything you'd rather avoid.", "Is it one hotel in particular? Write its name so there's no mix-up."],
  flight: ["This looks like it's about flights. Add the times you prefer and whether a stop is fine.", "For flights, say which leg it is, outbound or return, and how many bags you have.", "If it's about seats, write who needs to sit together."],
  car: ["This looks like it's about getting around. Add the day, the pick-up place and how many bags you have.", "For a car, say automatic or manual and who drives. For a transfer, the time and the address."],
  children: ["This looks like it's about the children. Their ages on the trip and any seat or bed they need help the most.", "With children, also say what time they usually eat and sleep, so the days fit them."],
  food: ["This looks like it's about food. Add allergies or diets first, then the kind of place you like.", "For a table, include the day, the time and how many people."],
  dates: ["This looks like a change of dates. Write the new days and whether they can move by one or two.", "For the calendar, say which part is fixed and which can change."],
  budget: ["This looks like it's about the price. Give a total or a price per night, and what you'd give up first.", "To compare prices, say which option you mean and what it has to include."],
  thanks: ["You're welcome. Anything else you write stays in this conversation.", "Noted. You can add more here any time."],
  greeting: ["Hello. Write what you need: a hotel, a flight, dates, food or documents.", "Hello again. What would you like to change or ask?"],
};

const quote = (body: string) => {
  const t = body.trim().replace(/\s+/g, " ");
  return t.length > 80 ? `${t.slice(0, 79).trimEnd()}…` : t;
};

/** The reply to `body`. `earlier`: the replies already in the thread, oldest first. */
export function autoReply(body: string, earlier: string[] = []): string {
  const topic = topicOf(body);
  const other = [
    `Your message is saved in this conversation: “${quote(body)}”. The trip and the day it's about would help.`,
    `Saved: “${quote(body)}”. If it changes a booking, say which one.`,
    `“${quote(body)}” is in the conversation. Is it about the hotel, the flight or a day of the trip?`,
  ];
  const options = topic === "other" ? other : [...REPLIES[topic], ...other];
  // Unused first; if all were used, the one used longest ago.
  return options.reduce((best, o) => (earlier.lastIndexOf(o) < earlier.lastIndexOf(best) ? o : best));
}
