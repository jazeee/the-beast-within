import frames from './frames.json' with { type: 'json' };

export const HERO_ANIMATIONS = frames.animations;

export const heroes = [
  { key: 'valkyrie', sheet: 'heroValkyrie', name: 'Diana', title: 'The Valkyrie' },
  { key: 'drifter', sheet: 'heroDrifter', name: 'Marcus', title: 'The Drifter' },
  { key: 'ranger', sheet: 'heroRanger', name: 'Erika', title: 'The Ranger' },
  { key: 'brawler', sheet: 'heroBrawler', name: 'Dante', title: 'The Brawler' },
];
