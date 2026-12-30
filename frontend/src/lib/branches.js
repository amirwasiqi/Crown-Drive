const STATE_NAMES = {
  CA: 'California', NY: 'New York', FL: 'Florida', TX: 'Texas', IL: 'Illinois', NV: 'Nevada',
  WA: 'Washington', MA: 'Massachusetts', GA: 'Georgia', CO: 'Colorado', AZ: 'Arizona',
};

export function stateName(state) {
  return STATE_NAMES[state] || state;
}

// Unsplash city photographs. Keep the same view in the directory and on the detail page.
const PHOTOS = {
  'beverly-hills': '1768172244716-1f29c7cb47c9', // unsplash.com/photos/y2k45TBNTiY
  miami: '1704080864842-2577d94ebb1c', // unsplash.com/photos/FaWLxxQvRl0
  chicago: '1743421339842-2b31491d4c8e', // unsplash.com/photos/jEH3HvX2Tkc
  'las-vegas': '1623107935331-7164fb0d6978', // unsplash.com/photos/PYaP4awj9Uc
  manhattan: '1767749505538-23e71d1af2c5', // unsplash.com/photos/Zmod14qJWws
  dallas: '1630360765440-ce2ee4f77203', // unsplash.com/photos/G6tJKSX6LEE
};

export function branchImage(slug, width = 900) {
  const photo = PHOTOS[slug] || '1486406146926-c627a92ad1ab';
  return `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=${width}&q=80`;
}
