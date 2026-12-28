// The hotels to look at in a country (mocks/hotels), for HT.
import { HOTELS_BY_COUNTRY, type CountryHotel } from "@/mocks/hotels";
import { countryName } from "./airportSearch";

/** The hotels of a country, those in `city` first. Empty when the country has none yet. */
export function hotelsIn(countryCode: string, city?: string): CountryHotel[] {
  const list = HOTELS_BY_COUNTRY[countryCode] ?? [];
  return [...list.filter((h) => h.city === city), ...list.filter((h) => h.city !== city)];
}

/** Country codes with hotels, by their name in English. */
export const hotelCountries = () => Object.keys(HOTELS_BY_COUNTRY).sort((a, b) => countryName(a).localeCompare(countryName(b), "en"));
