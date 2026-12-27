import type {COUNTRY_POINTS} from './country-points';

interface Stamp {
  code: keyof typeof COUNTRY_POINTS;
  note?: string;
  art?: number;
}

// Story order. Append a country with its two-letter code, e.g. {code: 'NZ'}.
// Notes are optional. Art identifies the postcard tile and stays with the country if reordered.
export const TRAVEL_STAMPS: readonly Stamp[] = [
  {code: 'CN', art: 0, note: 'The first page opens at sunrise. The Great Wall winds over the hills and disappears into the mist.'},
  {code: 'JP', art: 1, note: 'Across the sea, cherry blossoms frame a red pagoda and the snowy peak of Mount Fuji.'},
  {code: 'PH', art: 2, note: 'The mountains give way to islands. A little outrigger crosses a turquoise lagoon between limestone cliffs.'},
  {code: 'ID', art: 3, note: 'Further south, the sky turns violet. The roofs of a Balinese temple rise above the lake.'},
  {code: 'TH', art: 4, note: 'Back on the mainland, golden temple spires catch the last light along the river.'},
  {code: 'VN', art: 5, note: 'Night falls in Hội An. Lanterns light up the old town, one reflection at a time.'},
  {code: 'MY', art: 6, note: 'The trail turns toward the city. The Petronas Twin Towers shine above Kuala Lumpur at blue hour.'},
  {code: 'SG', art: 7, note: 'A different kind of forest lights up in Singapore. The Supertrees glow purple against the skyline.'},
  {code: 'IN', art: 8, note: 'Home in India, the story returns to sunrise. The Taj Mahal stands reflected in still water.'}
];
