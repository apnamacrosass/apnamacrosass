// Our own 5 × 7 letters for small displays: seven rows per sign, each row five dots written as one digit of base 32.
const ROWS = '0000000444440 4aaa0000aavavaa4fke5u4op248j3cik8lid4480000248884284222480 4lel40044v4400000c48000v00000000cc01248g0ehjlphe4c4444eeh1248vv2421he26aiv22vgu11he68guhhev124888ehhehheehhf12c0cc0cc00cc0c48248g84200v0v008421248eh12404eh1dlleehhhvhhuhhuhhuehggghesihhhisvgguggvvgguggg'
  + 'ehgnhhfhhhvhhhe44444e72222ichikokihggggggvhrllhhhhhpljhhehhhhheuhhugggehhhliduhhukihfgge11uv444444hhhhhhehhhhha4hhhlllahha4ahhhhha444v1248gve88888e0g84210e22222e4ah0000000000v8420000'
  + '00e1fhfggmphhu00egghe11djhhf00ehvge698s8880fhhf1eggmphhh40c444e20622icggikokic44444e00qllhh00mphhh00ehhhe00uhugg00djf1100mpggg00ege1u88s889600hhhjd00hhha400hhlla00ha4ah00hhf1e00v248v244844244444448442448008l200';
const DATA = ROWS.replace(/ /g, ''), DEGREE = 'ciic000';
export const glyph = code => { const s = code === 247 || code === 248 || code === 176 ? DEGREE : code >= 32 && code < 127 ? DATA.slice((code - 32) * 7, (code - 31) * 7) : 'vhhhhhv'; return Array.from(s, c => parseInt(c, 32)); };
