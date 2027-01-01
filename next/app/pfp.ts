// Night-style profile pictures. The same seed always draws the same picture.
// The seed only feeds the random numbers, so no user text ever reaches the markup.
const skies = [['#0b1026','#3b2f7a'],['#03182b','#14607a'],['#1a0b2e','#8a2f6b'],['#071a1c','#1c6b5a'],['#0d0f2b','#b0553f'],['#101a3d','#4f7fd1'],['#160a24','#5a3aa8'],['#1c1030','#d0785a']];
const glows = ['#ffe9b0','#d9ecff','#ffc9a3','#e3d4ff','#b8f5e3','#ffd0dd'];
const skins = ['#f3c9a8','#e0a77e','#c08458','#96603c','#6b4128'];
const hairs = ['#0b0d1a','#2b1a1a','#5a3222','#b5763a','#d9d4e8','#6a4bc4','#c2557f'];

export function pfp(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const id = 'pfp' + (h >>> 0).toString(36);
  const r = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const n = (a: number, b: number) => +(a + r() * (b - a)).toFixed(1);
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  const draw = pick([creature, planet, human]);
  const [top, bottom] = pick(skies);
  const glow = pick(glows);
  const stars = Array.from({length: 9}, () => `<circle cx="${n(4,60)}" cy="${n(4,38)}" r="${n(.5,1.2)}" fill="#fff" opacity="${n(.4,1)}"/>`).join('');
  const both = (part: string) => part + `<g transform="matrix(-1 0 0 1 64 0)">${part}</g>`;

  function creature() {
    const kind = pick(['cat','owl','bat','bunny','ghost']), dark = '#050a16';
    const gap = n(6.5,8), size = n(3,4.2), slit = r() < .5;
    const body = (w: number, y: number) => `<path d="M${32-w} 68V${y+14}Q${32-w} ${y} 32 ${y}T${32+w} ${y+14}V68Z" fill="${dark}"/>`;
    const shape = {
      cat: () => body(18,20) + both(`<path d="M14 36L15 11L28 22Z" fill="${dark}"/>`),
      owl: () => body(19,17) + both(`<path d="M13 32L12 13L27 19Z" fill="${dark}"/>`) + `<path d="M29.5 39h5L32 44.5z" fill="${glow}"/>`,
      bat: () => body(14,23) + both(`<path d="M20 42Q6 30 0 40V64H20ZM18 36L20 14L30 25Z" fill="${dark}"/>`),
      bunny: () => body(16,24) + `<ellipse cx="25" cy="17" rx="4.5" ry="13" fill="${dark}" transform="rotate(-8 25 17)"/><ellipse cx="39" cy="17" rx="4.5" ry="13" fill="${dark}" transform="rotate(${pick([8,24])} 39 17)"/>`,
      ghost: () => `<path d="M14 66V34a18 18 0 0 1 36 0V66l-6-6-6 6-6-6-6 6-6-6z" fill="#e8eefc"/>`,
    }[kind]!();
    const ghost = kind === 'ghost', y = ghost ? 32 : kind === 'bunny' ? 36 : 34;
    return `<circle cx="32" cy="27" r="21" fill="${glow}" opacity=".16"/>${shape}` +
      both(`<circle cx="${32-gap}" cy="${y}" r="${size}" fill="${ghost ? dark : glow}"/>` +
        (ghost ? '' : `<ellipse cx="${32-gap}" cy="${y}" rx="${slit ? .9 : 1.8}" ry="${slit ? size*.8 : 1.8}" fill="${dark}"/>`)) +
      (ghost ? `<ellipse cx="32" cy="${y+9}" rx="2.6" ry="${n(1.5,4)}" fill="${dark}"/>` : '');
  }

  function planet() {
    const R = n(14,17), tone = pick(skies.filter(s => s[0] !== top))[1], ring = r() < .55, rx = R*1.65, ry = R*.42;
    let surface = '';
    if (r() < .55) for (let y = 32-R; y < 32+R; y += n(5,8)) surface += `<rect y="${y}" width="64" height="${n(2,4)}" fill="${tone}" opacity="${n(.4,.8)}"/>`;
    else for (let i = 0; i < 5; i++) surface += `<circle cx="${n(20,44)}" cy="${n(20,44)}" r="${n(1.5,4)}" fill="${tone}" opacity=".55"/>`;
    return `<clipPath id="${id}c"><circle cx="32" cy="32" r="${R}"/></clipPath><g transform="rotate(${n(-35,35)} 32 32)">` +
      (ring ? `<ellipse cx="32" cy="32" rx="${rx}" ry="${ry}" fill="none" stroke="${tone}" stroke-width="2.6"/>` : '') +
      `<g clip-path="url(#${id}c)"><rect width="64" height="64" fill="${glow}"/>${surface}<circle cx="${32-R*.55}" cy="${32-R*.3}" r="${R*1.5}" fill="none" stroke="#020818" stroke-opacity=".4" stroke-width="${R*.9}"/></g>` +
      (ring ? `<path d="M${32-rx} 32A${rx} ${ry} 0 0 0 ${32+rx} 32" fill="none" stroke="${glow}" stroke-width="2.6"/>` : '') + '</g>' +
      (r() < .5 ? `<circle cx="${pick([12,52])}" cy="${n(12,17)}" r="${n(2.2,3.5)}" fill="${pick(glows)}"/>` : '');
  }

  // Asleep and faceless: the tilt, pillow, blanket and z's say it without any features.
  function human() {
    const skin = pick(skins), hair = pick(hairs), cloth = pick(['#26336b','#4a3a92','#1f6072','#8a3f66','#c9c3e6']);
    const style = Math.floor(r() * 6), side = pick([1,-1]), tilt = n(12,20);
    const back = [
      '', // short
      `<path d="M15 32Q15 11 32 11T49 32V58H15Z" fill="${hair}"/>`, // long
      `<circle cx="32" cy="10" r="6.5" fill="${hair}"/>`, // bun
      [[18,24],[24,16],[32,13],[40,16],[46,24],[17,33],[47,33]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${hair}"/>`).join(''), // curls
      `<path d="M15 32Q15 11 32 11T49 32V41Q49 46 44 46H20Q15 46 15 41Z" fill="${hair}"/>`, // bob
      '', // nightcap
    ][style];
    const fringe = r() < .5 ? `<path d="M18.5 32Q17 14 32 14T45.5 32Q43 24 36 22Q28 27 18.5 32Z" fill="${hair}"/>`
      : `<path d="M18.5 32Q17 14 32 14T45.5 32Q44 25 42 25H22Q20 25 18.5 32Z" fill="${hair}"/>`;
    const cap = style === 5 ? `<path d="M18 24Q20 9 34 8Q50 8 54 25Q46 17 45 24Z" fill="${cloth}"/><rect x="16.5" y="21" width="31" height="6" rx="3" fill="${glow}"/><circle cx="54" cy="27" r="3.6" fill="${glow}"/>` : '';
    const z = (x: number, y: number, w: number) => `<path d="M${x} ${y}h${w}l${-w} ${w}h${w}" fill="none" stroke="${glow}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<circle cx="32" cy="27" r="23" fill="${glow}" opacity=".14"/>` +
      `<g transform="${side < 0 ? 'matrix(-1 0 0 1 64 0)' : ''}"><rect x="18" y="33" width="50" height="24" rx="11" fill="#dfe3f5" transform="rotate(-8 43 45)"/>` +
      `<g transform="translate(2 4) rotate(${tilt} 32 40)">${back}<path d="M19.5 30Q19.5 17 32 17T44.5 30Q44.5 47 32 47T19.5 30Z" fill="${skin}"/>${fringe}${cap}</g>` +
      `<path d="M-2 68V55Q14 44 32 48T66 51V68Z" fill="${cloth}"/><path d="M-2 55Q14 44 32 48T66 51" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2.4"/></g>` +
      (side > 0 ? z(13,20,5) + z(8,11,3.5) : z(46,20,5) + z(52.5,11,3.5));
  }

  const art = draw();
  return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="64" height="64" fill="url(#${id})"/>${stars}${art}`;
}
