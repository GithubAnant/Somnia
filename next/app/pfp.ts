// Night-style profile pictures. The same seed always draws the same picture.
// The seed only feeds the random numbers, so no user text ever reaches the markup.
const skies = [['#0b1026','#3b2f7a'],['#03182b','#14607a'],['#1a0b2e','#8a2f6b'],['#071a1c','#1c6b5a'],['#0d0f2b','#b0553f'],['#101a3d','#4f7fd1'],['#160a24','#5a3aa8'],['#1c1030','#d0785a']];
const glows = ['#ffe9b0','#d9ecff','#ffc9a3','#e3d4ff','#b8f5e3','#ffd0dd'];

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
  const draw = pick([creature, planet, sleeper]);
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

  // The plain profile icon, dressed for bed.
  function sleeper() {
    const tone = pick(['#c9d8f5','#d8cdf5','#bfe6e0','#f3cfdc','#f5dcc0']);
    const cloth = pick(['#26336b','#4a3a92','#1f6072','#8a3f66']);
    const look = pick(['cap','cap','mask','blanket','moon','stars','cloud','headphones']);
    const star = (x: number, y: number, w: number) => `<path d="M${x} ${y-w}Q${x} ${y} ${x+w} ${y}Q${x} ${y} ${x} ${y+w}Q${x} ${y} ${x-w} ${y}Q${x} ${y} ${x} ${y-w}Z" fill="#fff3c4"/>`;
    const z = (x: number, y: number, w: number) => `<path d="M${x} ${y}h${w}l${-w} ${w}h${w}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    const behind = look === 'moon' ? `<path d="M37 5A24 24 0 1 0 57 38A20 20 0 0 1 37 5Z" fill="#fff3c4"/>`
      : look === 'blanket' ? `<path d="M10 68V34Q10 9 32 9T54 34V68Z" fill="${cloth}"/>` : '';
    const front = {
      cap: `<path d="M19 24Q20 8 35 8Q51 9 54 27Q47 19 45 24Z" fill="${cloth}"/><rect x="17.5" y="20.5" width="29" height="6" rx="3" fill="${glow}"/><circle cx="54" cy="29" r="3.8" fill="${glow}"/>`,
      mask: `<path d="M19.5 27h25" stroke="${cloth}" stroke-width="3"/><rect x="20.5" y="21.5" width="23" height="11.5" rx="5.7" fill="${cloth}" stroke="${glow}" stroke-width="1.6"/>`,
      blanket: `<path d="M10 68V56Q22 64 32 64T54 56V68Z" fill="${cloth}"/>`,
      moon: '',
      stars: star(17,19,4.5) + star(32,9.5,6) + star(47,19,4.5),
      cloud: `<path d="M-2 68V56a9 9 0 0 1 14-5a11 11 0 0 1 19-1a10 10 0 0 1 17 1a9 9 0 0 1 18 5V68Z" fill="#f1f3ff"/>`,
      headphones: `<path d="M19 29V27a13 13 0 0 1 26 0v2" fill="none" stroke="${cloth}" stroke-width="3.4"/><rect x="15.5" y="25" width="6.5" height="11" rx="3.2" fill="${cloth}"/><rect x="42" y="25" width="6.5" height="11" rx="3.2" fill="${cloth}"/>`,
    }[look]!;
    return `${behind}<path d="M10 68Q10 45 32 45T54 68Z" fill="${tone}"/><circle cx="32" cy="28" r="12.5" fill="${tone}"/>${front}` +
      (look !== 'stars' && look !== 'moon' && look !== 'blanket' && (look === 'mask' || r() < .6) ? z(10,19,4.5) + z(15,11.5,3.2) : '');
  }

  const art = draw();
  return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="64" height="64" fill="url(#${id})"/>${stars}${art}`;
}
