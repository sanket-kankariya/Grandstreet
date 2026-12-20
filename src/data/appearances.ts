import type { AppearanceOption, RoomSettings } from '../types/game';

export const APPEARANCES: AppearanceOption[] = [
  { id: 'lime', name: 'Lime', color: '#b6df48', glow: 'rgba(182, 223, 72, 0.45)' },
  { id: 'amber', name: 'Amber', color: '#f8c332', glow: 'rgba(248, 195, 50, 0.45)' },
  { id: 'orange', name: 'Orange', color: '#f77b2d', glow: 'rgba(247, 123, 45, 0.45)' },
  { id: 'coral', name: 'Coral', color: '#cf4842', glow: 'rgba(207, 72, 66, 0.45)' },
  { id: 'sky', name: 'Sky', color: '#5697e8', glow: 'rgba(86, 151, 232, 0.45)' },
  { id: 'cyan', name: 'Cyan', color: '#64e5f0', glow: 'rgba(100, 229, 240, 0.45)' },
  { id: 'teal', name: 'Teal', color: '#009b86', glow: 'rgba(0, 155, 134, 0.45)' },
  { id: 'green', name: 'Emerald', color: '#52e043', glow: 'rgba(82, 224, 67, 0.45)' },
  { id: 'taupe', name: 'Bronze', color: '#a07557', glow: 'rgba(160, 117, 87, 0.45)' },
  { id: 'magenta', name: 'Magenta', color: '#b62a8f', glow: 'rgba(182, 42, 143, 0.45)' },
  { id: 'pink', name: 'Rose', color: '#f4679a', glow: 'rgba(244, 103, 154, 0.45)' },
  { id: 'indigo', name: 'Violet', color: '#5b42b8', glow: 'rgba(91, 66, 184, 0.45)' },
];

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  maxPlayers: 4,
  isPrivate: true,
  allowBots: true,
  onlyLoggedIn: false,
  boardMap: 'classic',
  doubleFullSetRent: true,
  vacationCash: true,
  auction: true,
  noRentInPrison: true,
  mortgage: true,
  evenBuild: true,
  startingCash: 1500,
  randomizeOrder: true,
};

export const BOT_NAME_POOL = [
  'Modest Sock',
  'Ugly Credit',
  'Greedy Solid',
  'Clever Vault',
  'Lucky Mint',
  'Sharp Coin',
  'Bold Deed',
];
