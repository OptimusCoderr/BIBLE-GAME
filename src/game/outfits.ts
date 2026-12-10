import type { Look } from './types';

export interface Outfit { id: string; name: string; desc: string; unlock: 'start' | number | `level:${number}`; look: Look }

export const OUTFITS: Outfit[] = [
  { id: 'linen', name: 'Plain Linen', desc: 'A simple traveler’s tunic.', unlock: 'start', look: { robe: '#e9dcc0', sash: '#a0703c', head: 'none' } },
  { id: 'wrap', name: 'Desert Wrap', desc: 'A cool headwrap for long roads.', unlock: 'start', look: { robe: '#d9a066', sash: '#6b3f1d', head: 'wrap', headColor: '#f4e7c9' } },
  { id: 'garden', name: 'Garden Green', desc: 'Earned in the Garden of Eden.', unlock: 3, look: { robe: '#7fb86a', sash: '#e8d27a', head: 'none' } },
  { id: 'ark', name: 'Ark Builder’s Apron', desc: 'Earned building the Ark with Noah.', unlock: 9, look: { robe: '#8c6a4a', sash: '#3d2b1a', head: 'wrap', headColor: '#c9b28a' } },
  { id: 'rainbow', name: 'Covenant Sash', desc: 'Earned at the rainbow covenant.', unlock: 12, look: { robe: '#f2ede2', sash: '#e05d5d', head: 'none' } },
  { id: 'traveler', name: 'Pilgrim’s Robe', desc: 'Earned answering the call of Abram.', unlock: 14, look: { robe: '#5d7fb0', sash: '#e8c46b', head: 'wrap', headColor: '#e9dcc0' } },
  { id: 'starlit', name: 'Starlit Mantle', desc: 'Earned counting the stars.', unlock: 18, look: { robe: '#2f3f7a', sash: '#f6d77a', head: 'hood', headColor: '#2f3f7a' } },
  { id: 'shepherd', name: 'Shepherd’s Cloak', desc: 'Earned facing Goliath.', unlock: 162, look: { robe: '#b88b5a', sash: '#7a4b23', head: 'hood', headColor: '#d8c39a', staff: true } },
  { id: 'scholar', name: 'Scroll Keeper', desc: 'Reach level 5.', unlock: 'level:5', look: { robe: '#7a3f6f', sash: '#f1c75b', head: 'wrap', headColor: '#f1c75b' } },
];

export const SKIN_TONES = ['#f3d2b3', '#e0ac85', '#c68a5f', '#9c6644', '#6e4630', '#4a2f22'];
export const HAIR_COLORS = ['#2b1d14', '#5a3a22', '#8a5a2b', '#c9a15e', '#d9d2c5'];
