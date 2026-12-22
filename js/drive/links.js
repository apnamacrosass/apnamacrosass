// Pages with real pictures and sound of a country. They open in a new tab.
const q = encodeURIComponent, place = c => (c.cap ? c.cap + ', ' : '') + c.n;
export const links = c => [['▶ Real driving videos', `https://www.youtube.com/results?search_query=${q('driving in ' + place(c) + ' 4K')}`], ['🚶 Real walking videos', `https://www.youtube.com/results?search_query=${q('walking tour ' + place(c) + ' 4K')}`], ['🗺️ Google Maps', `https://www.google.com/maps/search/?api=1&query=${q(place(c))}`], ['📻 Live radio', 'https://radio.garden/']];
