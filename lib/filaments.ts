export const filaments = [
  {
    name: 'Lagoon',
    base: '#104777',
    tip: '#4aceba',
    studio: 0,
    grade: 'hue-rotate(0deg) saturate(.83)',
  },
  {
    name: 'Amethyst',
    base: '#393576',
    tip: '#c6a0f4',
    studio: 2,
    grade: 'hue-rotate(81deg) saturate(.62)',
  },
  {
    name: 'Pewter',
    base: '#38404b',
    tip: '#ced5db',
    studio: 6,
    grade: 'hue-rotate(0deg) saturate(.09)',
  },
]
export type Filament = (typeof filaments)[number]
