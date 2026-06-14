// Weapon definitions for CS2 clone
const WEAPONS = {
  // ─── Pistols ───
  glock: {
    id: 'glock', name: 'Glock-18', price: 0, team: 'T',
    damage: 28, armor_pen: 0.47, headshot_mult: 4.0,
    rate: 400, mag: 20, reserve: 120, reload_time: 2.2,
    accuracy: 0.92, move_accuracy: 0.80, range: 400,
    pellets: 1, spread: 2.5, recoil: 1.2,
    draw_time: 0.4, color: '#aaa', bullet_color: '#ff0',
  },
  usp: {
    id: 'usp', name: 'USP-S', price: 0, team: 'CT',
    damage: 35, armor_pen: 0.51, headshot_mult: 4.0,
    rate: 352, mag: 12, reserve: 24, reload_time: 2.2,
    accuracy: 0.96, move_accuracy: 0.84, range: 500,
    pellets: 1, spread: 1.8, recoil: 1.0,
    draw_time: 0.4, color: '#aaa', bullet_color: '#ff0',
  },
  p250: {
    id: 'p250', name: 'P250', price: 300, team: 'ANY',
    damage: 38, armor_pen: 0.94, headshot_mult: 4.0,
    rate: 400, mag: 13, reserve: 26, reload_time: 2.1,
    accuracy: 0.93, move_accuracy: 0.78, range: 500,
    pellets: 1, spread: 2.2, recoil: 1.5,
    draw_time: 0.4, color: '#aaa', bullet_color: '#ff0',
  },
  deagle: {
    id: 'deagle', name: 'Desert Eagle', price: 700, team: 'ANY',
    damage: 63, armor_pen: 0.93, headshot_mult: 4.1,
    rate: 267, mag: 7, reserve: 35, reload_time: 2.2,
    accuracy: 0.90, move_accuracy: 0.65, range: 800,
    pellets: 1, spread: 3.5, recoil: 5.0,
    draw_time: 0.5, color: '#888', bullet_color: '#fa0',
  },

  // ─── Rifles ───
  ak47: {
    id: 'ak47', name: 'AK-47', price: 2700, team: 'T',
    damage: 36, armor_pen: 0.775, headshot_mult: 4.0,
    rate: 600, mag: 30, reserve: 90, reload_time: 2.5,
    accuracy: 0.88, move_accuracy: 0.65, range: 900,
    pellets: 1, spread: 2.0, recoil: 3.5,
    draw_time: 0.6, color: '#8B4513', bullet_color: '#f60',
  },
  m4a1: {
    id: 'm4a1', name: 'M4A1-S', price: 2900, team: 'CT',
    damage: 33, armor_pen: 0.70, headshot_mult: 4.0,
    rate: 600, mag: 25, reserve: 75, reload_time: 3.1,
    accuracy: 0.91, move_accuracy: 0.70, range: 850,
    pellets: 1, spread: 1.7, recoil: 2.8,
    draw_time: 0.6, color: '#555', bullet_color: '#aaf',
  },
  galil: {
    id: 'galil', name: 'Galil AR', price: 1800, team: 'T',
    damage: 30, armor_pen: 0.775, headshot_mult: 4.0,
    rate: 667, mag: 35, reserve: 90, reload_time: 2.8,
    accuracy: 0.86, move_accuracy: 0.62, range: 700,
    pellets: 1, spread: 2.5, recoil: 3.0,
    draw_time: 0.6, color: '#6B8E23', bullet_color: '#f60',
  },
  famas: {
    id: 'famas', name: 'FAMAS', price: 2050, team: 'CT',
    damage: 30, armor_pen: 0.70, headshot_mult: 4.0,
    rate: 667, mag: 25, reserve: 75, reload_time: 2.8,
    accuracy: 0.87, move_accuracy: 0.65, range: 750,
    pellets: 1, spread: 2.2, recoil: 2.8,
    draw_time: 0.6, color: '#708090', bullet_color: '#aaf',
  },

  // ─── Sniper ───
  awp: {
    id: 'awp', name: 'AWP', price: 4750, team: 'ANY',
    damage: 115, armor_pen: 0.975, headshot_mult: 4.0,
    rate: 41, mag: 10, reserve: 30, reload_time: 3.7,
    accuracy: 0.99, move_accuracy: 0.30, range: 1500,
    pellets: 1, spread: 0.5, recoil: 8.0,
    draw_time: 1.1, color: '#228B22', bullet_color: '#0ff',
    sniper: true,
  },

  // ─── SMG ───
  mp5: {
    id: 'mp5', name: 'MP5-SD', price: 1500, team: 'ANY',
    damage: 27, armor_pen: 0.60, headshot_mult: 4.0,
    rate: 857, mag: 30, reserve: 120, reload_time: 2.1,
    accuracy: 0.89, move_accuracy: 0.82, range: 550,
    pellets: 1, spread: 2.0, recoil: 1.8,
    draw_time: 0.5, color: '#555', bullet_color: '#ff0',
  },
  mac10: {
    id: 'mac10', name: 'MAC-10', price: 1050, team: 'T',
    damage: 29, armor_pen: 0.576, headshot_mult: 4.0,
    rate: 800, mag: 30, reserve: 100, reload_time: 3.0,
    accuracy: 0.85, move_accuracy: 0.80, range: 450,
    pellets: 1, spread: 3.0, recoil: 1.6,
    draw_time: 0.5, color: '#333', bullet_color: '#ff0',
  },

  // ─── Heavy ───
  nova: {
    id: 'nova', name: 'Nova', price: 1050, team: 'ANY',
    damage: 26, armor_pen: 0.50, headshot_mult: 1.5,
    rate: 68, mag: 8, reserve: 32, reload_time: 2.0,
    accuracy: 0.82, move_accuracy: 0.65, range: 350,
    pellets: 9, spread: 8.0, recoil: 6.0,
    draw_time: 0.8, color: '#8B4513', bullet_color: '#fa0',
    shotgun: true,
  },

  // ─── Equipment ───
  knife: {
    id: 'knife', name: 'Knife', price: 0, team: 'ANY',
    damage: 65, armor_pen: 1.0, headshot_mult: 2.5,
    rate: 64, mag: 1, reserve: 999, reload_time: 0,
    accuracy: 1.0, move_accuracy: 1.0, range: 80,
    pellets: 1, spread: 0, recoil: 0,
    draw_time: 0.3, color: '#ccc', bullet_color: '#fff',
    melee: true,
  },
};

// Buy menu layout
const BUY_MENU = {
  pistols: {
    label: 'Pistols',
    items: ['p250', 'deagle'],
  },
  rifles: {
    label: 'Rifles',
    items_T:  ['galil', 'ak47'],
    items_CT: ['famas', 'm4a1'],
  },
  smgs: {
    label: 'SMGs',
    items: ['mac10', 'mp5'],
  },
  heavy: {
    label: 'Heavy',
    items: ['nova'],
  },
  snipers: {
    label: 'Snipers',
    items: ['awp'],
  },
};
