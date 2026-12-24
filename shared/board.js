// Grandstreet shared board definitions (Classic 40-tile & Worldwide 48-tile).
// Single source of truth for the authoritative server engine, validation, and bots.

export const CURRENCY = '$';

export const PLAYER_COLORS = [
  '#cf4842', // coral
  '#5697e8', // sky
  '#b6df48', // lime
  '#f8c332', // amber
  '#f77b2d', // orange
  '#64e5f0', // cyan
  '#009b86', // teal
  '#f4679a', // pink
];

export const APPEARANCE_COLOR_MAP = {
  lime: '#b6df48',
  amber: '#f8c332',
  orange: '#f77b2d',
  coral: '#cf4842',
  sky: '#5697e8',
  cyan: '#64e5f0',
  teal: '#009b86',
  green: '#52e043',
  taupe: '#a07557',
  magenta: '#b62a8f',
  pink: '#f4679a',
  indigo: '#5b42b8',
};

function city(id, name, price, country, group, groupColor, rents, housePrice) {
  return {
    id,
    name,
    type: 'city',
    price,
    country,
    group,
    groupColor,
    rents,
    housePrice,
    hotelPrice: housePrice,
  };
}

function airport(id, name) {
  return {
    id,
    name,
    type: 'station',
    price: 200,
    group: 'airports',
    groupColor: '#9ca3af',
    rents: [25, 50, 100, 200],
  };
}

function utility(id, name, utilityKind) {
  return {
    id,
    name,
    type: 'utility',
    price: 150,
    utilityKind,
    group: 'utilities',
    groupColor: '#60a5fa',
  };
}

export const BOARDS = {
  classic: {
    id: 'classic',
    name: 'Classic',
    sideCount: 9,
    tiles: [
      { id: 'start', name: 'START', type: 'start' },
      city('salvador', 'Salvador', 60, 'BR', 'br', '#68b44c', [2, 10, 30, 90, 150, 240], 50),
      { id: 'treasure-1', name: 'Treasure', type: 'treasure' },
      city('rio', 'Rio', 60, 'BR', 'br', '#68b44c', [4, 20, 60, 180, 320, 450], 50),
      { id: 'earnings-tax', name: 'Earnings Tax', type: 'tax', rate: 0.1 },
      airport('tlv-airport', 'TLV Airport'),
      city('tel-aviv', 'Tel Aviv', 100, 'IL', 'il', '#6bb8f0', [6, 30, 90, 270, 400, 550], 50),
      city('haifa', 'Haifa', 110, 'IL', 'il', '#6bb8f0', [6, 30, 90, 270, 400, 550], 50),
      { id: 'surprise-1', name: 'Surprise', type: 'surprise' },
      city('jerusalem', 'Jerusalem', 120, 'IL', 'il', '#6bb8f0', [8, 40, 100, 300, 450, 600], 50),
      { id: 'prison', name: 'In Prison', type: 'jail' },
      city('venice', 'Venice', 130, 'IT', 'it', '#48c78e', [10, 50, 150, 450, 625, 750], 100),
      utility('power-company', 'Power Company', 'power'),
      city('milan', 'Milan', 140, 'IT', 'it', '#48c78e', [10, 50, 150, 450, 625, 750], 100),
      city('rome', 'Rome', 160, 'IT', 'it', '#48c78e', [12, 60, 180, 500, 700, 900], 100),
      airport('muc-airport', 'MUC Airport'),
      city('frankfurt', 'Frankfurt', 180, 'DE', 'de', '#f59e0b', [14, 70, 200, 550, 750, 950], 100),
      { id: 'treasure-2', name: 'Treasure', type: 'treasure' },
      city('munich', 'Munich', 190, 'DE', 'de', '#f59e0b', [14, 70, 200, 550, 750, 950], 100),
      city('berlin', 'Berlin', 200, 'DE', 'de', '#f59e0b', [16, 80, 220, 600, 800, 1000], 100),
      { id: 'vacation', name: 'Vacation', type: 'holiday' },
      city('shenzhen', 'Shenzhen', 210, 'CN', 'cn', '#ef4444', [18, 90, 250, 700, 875, 1050], 150),
      { id: 'surprise-2', name: 'Surprise', type: 'surprise' },
      city('beijing', 'Beijing', 220, 'CN', 'cn', '#ef4444', [18, 90, 250, 700, 875, 1050], 150),
      city('shanghai', 'Shanghai', 240, 'CN', 'cn', '#ef4444', [20, 100, 300, 750, 925, 1100], 150),
      airport('cdg-airport', 'CDG Airport'),
      city('lyon', 'Lyon', 260, 'FR', 'fr', '#60a5fa', [22, 110, 330, 800, 975, 1150], 150),
      utility('water-company', 'Water Company', 'water'),
      city('toulouse', 'Toulouse', 270, 'FR', 'fr', '#60a5fa', [22, 110, 330, 800, 975, 1150], 150),
      city('paris', 'Paris', 280, 'FR', 'fr', '#60a5fa', [24, 120, 360, 850, 1025, 1200], 150),
      { id: 'go-to-prison', name: 'Go to prison', type: 'goToJail' },
      city('liverpool', 'Liverpool', 290, 'GB', 'gb', '#ec4899', [26, 130, 390, 900, 1100, 1275], 200),
      city('manchester', 'Manchester', 300, 'GB', 'gb', '#ec4899', [26, 130, 390, 900, 1100, 1275], 200),
      { id: 'treasure-3', name: 'Treasure', type: 'treasure' },
      city('london', 'London', 320, 'GB', 'gb', '#ec4899', [28, 150, 450, 1000, 1200, 1400], 200),
      airport('jfk-airport', 'JFK Airport'),
      { id: 'surprise-3', name: 'Surprise', type: 'surprise' },
      city('san-francisco', 'San Francisco', 360, 'US', 'us', '#8b5cf6', [35, 175, 500, 1100, 1300, 1500], 200),
      { id: 'premium-tax', name: 'Premium Tax', type: 'tax', amount: 75 },
      city('new-york', 'New York', 400, 'US', 'us', '#8b5cf6', [50, 200, 600, 1400, 1700, 2000], 200),
    ],
  },
  worldwide: {
    id: 'worldwide',
    name: 'Mr. Worldwide',
    sideCount: 11,
    tiles: [
      { id: 'start', name: 'START', type: 'start' },
      city('salvador', 'Salvador', 60, 'BR', 'br', '#68b44c', [2, 10, 30, 90, 150, 240], 50),
      { id: 'treasure-1', name: 'Treasure', type: 'treasure' },
      city('rio', 'Rio', 60, 'BR', 'br', '#68b44c', [4, 20, 60, 180, 320, 450], 50),
      { id: 'earnings-tax', name: 'Earnings Tax', type: 'tax', rate: 0.1 },
      city('tel-aviv', 'Tel Aviv', 100, 'IL', 'il', '#6bb8f0', [6, 30, 90, 270, 400, 550], 50),
      airport('tlv-airport', 'TLV Airport'),
      city('haifa', 'Haifa', 110, 'IL', 'il', '#6bb8f0', [6, 30, 90, 270, 400, 550], 50),
      city('jerusalem', 'Jerusalem', 120, 'IL', 'il', '#6bb8f0', [8, 40, 100, 300, 450, 600], 50),
      { id: 'surprise-1', name: 'Surprise', type: 'surprise' },
      city('mumbai', 'Mumbai', 130, 'IN', 'in', '#a855f7', [8, 40, 100, 300, 450, 600], 50),
      city('new-delhi', 'New Delhi', 130, 'IN', 'in', '#a855f7', [10, 50, 150, 450, 625, 750], 50),
      { id: 'prison', name: 'In Prison', type: 'jail' },
      city('venice', 'Venice', 140, 'IT', 'it', '#48c78e', [10, 50, 150, 450, 625, 750], 100),
      city('bologna', 'Bologna', 140, 'IT', 'it', '#48c78e', [10, 50, 150, 450, 625, 750], 100),
      utility('power-company', 'Power Company', 'power'),
      city('milan', 'Milan', 150, 'IT', 'it', '#48c78e', [12, 60, 180, 500, 700, 900], 100),
      city('rome', 'Rome', 160, 'IT', 'it', '#48c78e', [12, 60, 180, 500, 700, 900], 100),
      airport('muc-airport', 'MUC Airport'),
      city('frankfurt', 'Frankfurt', 180, 'DE', 'de', '#f59e0b', [14, 70, 200, 550, 750, 950], 100),
      { id: 'treasure-2', name: 'Treasure', type: 'treasure' },
      city('munich', 'Munich', 180, 'DE', 'de', '#f59e0b', [14, 70, 200, 550, 750, 950], 100),
      utility('gas-company', 'Gas Company', 'gas'),
      city('berlin', 'Berlin', 200, 'DE', 'de', '#f59e0b', [16, 80, 220, 600, 800, 1000], 100),
      { id: 'vacation', name: 'Vacation', type: 'holiday' },
      city('shenzhen', 'Shenzhen', 210, 'CN', 'cn', '#ef4444', [18, 90, 250, 700, 875, 1050], 150),
      { id: 'surprise-2', name: 'Surprise', type: 'surprise' },
      city('beijing', 'Beijing', 220, 'CN', 'cn', '#ef4444', [18, 90, 250, 700, 875, 1050], 150),
      { id: 'treasure-3', name: 'Treasure', type: 'treasure' },
      city('shanghai', 'Shanghai', 240, 'CN', 'cn', '#ef4444', [20, 100, 300, 750, 925, 1100], 150),
      airport('cdg-airport', 'CDG Airport'),
      city('toulouse', 'Toulouse', 260, 'FR', 'fr', '#60a5fa', [22, 110, 330, 800, 975, 1150], 150),
      city('paris', 'Paris', 280, 'FR', 'fr', '#60a5fa', [24, 120, 360, 850, 1025, 1200], 150),
      utility('water-company', 'Water Company', 'water'),
      city('yokohama', 'Yokohama', 280, 'JP', 'jp', '#38bdf8', [24, 120, 360, 850, 1025, 1200], 150),
      city('tokyo', 'Tokyo', 290, 'JP', 'jp', '#38bdf8', [26, 130, 390, 900, 1100, 1275], 150),
      { id: 'go-to-prison', name: 'Go to prison', type: 'goToJail' },
      city('liverpool', 'Liverpool', 300, 'GB', 'gb', '#ec4899', [26, 130, 390, 900, 1100, 1275], 200),
      city('manchester', 'Manchester', 300, 'GB', 'gb', '#ec4899', [26, 130, 390, 900, 1100, 1275], 200),
      { id: 'treasure-4', name: 'Treasure', type: 'treasure' },
      city('birmingham', 'Birmingham', 320, 'GB', 'gb', '#ec4899', [28, 150, 450, 1000, 1200, 1400], 200),
      city('london', 'London', 320, 'GB', 'gb', '#ec4899', [28, 150, 450, 1000, 1200, 1400], 200),
      airport('jfk-airport', 'JFK Airport'),
      city('los-angeles', 'Los Angeles', 350, 'US', 'us', '#8b5cf6', [35, 175, 500, 1100, 1300, 1500], 200),
      { id: 'surprise-3', name: 'Surprise', type: 'surprise' },
      city('san-francisco', 'San Francisco', 360, 'US', 'us', '#8b5cf6', [35, 175, 500, 1100, 1300, 1500], 200),
      { id: 'premium-tax', name: 'Premium Tax', type: 'tax', amount: 75 },
      city('new-york', 'New York', 400, 'US', 'us', '#8b5cf6', [50, 200, 600, 1400, 1700, 2000], 200),
    ],
  },
};

export const TILES = BOARDS.classic.tiles;

export function getBoard(boardMap = 'classic') {
  return boardMap === 'worldwide' ? BOARDS.worldwide : BOARDS.classic;
}

export function getTiles(boardMap = 'classic') {
  return getBoard(boardMap).tiles;
}

export function getJailIndex(boardMap = 'classic') {
  const tiles = getTiles(boardMap);
  const idx = tiles.findIndex((t) => t.type === 'jail');
  return idx >= 0 ? idx : 10;
}

export const DECKS = {
  treasure: [
    { id: 'tr-wallet', text: 'You found a wallet containing some cash. Collect $200.', effect: { kind: 'collect', amount: 200 } },
    { id: 'tr-sibling', text: 'You received $100 from your sibling.', effect: { kind: 'collect', amount: 100 } },
    { id: 'tr-stocks', text: 'From trading stocks you earned $50.', effect: { kind: 'collect', amount: 50 } },
    { id: 'tr-holidays', text: 'Happy holidays! Receive $20.', effect: { kind: 'collect', amount: 20 } },
    { id: 'tr-birthday', text: 'Happy birthday! Collect $10 from every player.', effect: { kind: 'collectFromEach', amount: 10 } },
    { id: 'tr-prison', text: 'Go to prison.', effect: { kind: 'jail' } },
    { id: 'tr-hospital', text: 'Hospital bills arrived. Pay $100.', effect: { kind: 'pay', amount: 100 } },
    { id: 'tr-refund', text: 'Tax refund approved! Collect $50.', effect: { kind: 'collect', amount: 50 } },
    { id: 'tr-repairs', text: 'Property maintenance: Pay $40 per house and $115 per hotel.', effect: { kind: 'repairs', house: 40, hotel: 115 } },
    { id: 'tr-pardon', text: 'Received a Pardon card.', effect: { kind: 'pardon' } },
  ],
  surprise: [
    { id: 'su-dividend', text: 'Stock agency pays you dividend of $60.', effect: { kind: 'collect', amount: 60 } },
    { id: 'su-shanghai', text: 'Advance to Shanghai.', effect: { kind: 'moveToName', tileName: 'Shanghai' } },
    { id: 'su-pardon', text: 'Received a Pardon card.', effect: { kind: 'pardon' } },
    { id: 'su-prison', text: 'Go to prison.', effect: { kind: 'jail' } },
    { id: 'su-start', text: 'Advance to START.', effect: { kind: 'moveTo', index: 0 } },
    { id: 'su-newyork', text: 'Advance to New York.', effect: { kind: 'moveToName', tileName: 'New York' } },
    { id: 'su-salvador', text: 'Advance to Salvador.', effect: { kind: 'moveToName', tileName: 'Salvador' } },
    { id: 'su-fine', text: 'Speeding fine! Pay $50.', effect: { kind: 'pay', amount: 50 } },
    { id: 'su-back3', text: 'Move back 3 spaces.', effect: { kind: 'moveBy', steps: -3 } },
    { id: 'su-loan', text: 'Your building loan matures. Collect $150.', effect: { kind: 'collect', amount: 150 } },
  ],
};
