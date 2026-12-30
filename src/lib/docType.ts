// The type of a document from its file name. Nothing reads the photo, and choosing a type by hand teaches it nothing.
import type { WalletDocType } from "./types";

const word = (list: string) => new RegExp(`(^|[^a-z])(${list})([^a-z]|$)`);
const RULES: [WalletDocType, RegExp][] = [
  ["passport", /passport|pasaporte/],
  ["boarding_pass", new RegExp(`boarding|embarque|${word("bp").source}`)],
  ["visa", /visa/],
  ["booking", /booking|hotel|confirmation|reservation|reserva/],
  ["insurance", /insurance|seguro/],
  ["vaccine", /vaccin|vacuna/],
  ["loyalty", /loyalty|frequent.?flyer|membership/],
  ["id", new RegExp(`id.?card|driver.?s?.?licen[cs]e|identity|identidad|cedula|${word("id|ids|dni|licen[cs]e|licencia").source}`)],
];

export function typeFromName(fileName: string): WalletDocType | null {
  const n = fileName.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return RULES.find(([, re]) => re.test(n))?.[0] ?? null;
}
