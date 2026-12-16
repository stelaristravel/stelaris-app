// Partner link builders (PROTOTYPE_SPEC §8). Pure functions: trip in, URL out.
// Verify the formats before launch; in the prototype they are only links.

export type LinkTrip = {
  startDate: string; // YYYY-MM-DD
  endDate: string;
  travelers: { adults: number; children: number };
  destination: { city: string; airportCode: string };
};

const yymmdd = (iso: string) => iso.slice(2).replaceAll("-", "");

/** https://www.google.com/travel/flights?q=Flights%20to%20{DEST}%20from%20{ORIG}%20on%20{YYYY-MM-DD}%20through%20{YYYY-MM-DD} */
export function googleFlights(trip: LinkTrip, homeAirport: string): string {
  const q = `Flights to ${trip.destination.airportCode.toUpperCase()} from ${homeAirport.toUpperCase()} on ${trip.startDate} through ${trip.endDate}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}`;
}

/** https://www.skyscanner.com/transport/flights/{orig}/{dest}/{yymmdd}/{yymmdd}/?adultsv2={n} */
export function skyscanner(trip: LinkTrip, homeAirport: string): string {
  const orig = homeAirport.toLowerCase();
  const dest = trip.destination.airportCode.toLowerCase();
  return `https://www.skyscanner.com/transport/flights/${orig}/${dest}/${yymmdd(trip.startDate)}/${yymmdd(trip.endDate)}/?adultsv2=${trip.travelers.adults}`;
}

/** https://www.expedia.com/Hotel-Search?destination={city}&startDate={YYYY-MM-DD}&endDate={YYYY-MM-DD}&adults={n} */
export function expediaHotels(trip: LinkTrip): string {
  return `https://www.expedia.com/Hotel-Search?destination=${encodeURIComponent(trip.destination.city)}&startDate=${trip.startDate}&endDate=${trip.endDate}&adults=${trip.travelers.adults}`;
}

/** https://www.google.com/travel/search?q=hotels%20in%20{city} */
export function googleHotels(trip: LinkTrip): string {
  return `https://www.google.com/travel/search?q=${encodeURIComponent(`hotels in ${trip.destination.city}`)}`;
}

/**
 * Not in §8: the "Getting around" tips link to a plain web search until partners are chosen
 * (open question §11.4: bikes providers). Replace with partner builders when decided.
 */
export function webSearch(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
