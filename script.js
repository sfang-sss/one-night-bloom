

/* =========================================================================
   1. THE NIGHT — minutes after 20:00 (0 = 20:00, 210 = 23:30)
   ========================================================================= */
const FULL    = 105;   // 21:45 fully open
const CLOSING = 145;   // 22:25 starts to close (full bloom lasts about 40 minutes)
const CLOSED  = 210;   // 23:30 closed

function openness(minutes) {         // how open the flower is: 0 = closed, 1 = fully open
  if (minutes < FULL) {
    return minutes / FULL;                                  // opening
  } else if (minutes < CLOSING) {
    return 1;                                               // fully open
  } else {
    return 1 - (minutes - CLOSING) / (CLOSED - CLOSING);    // closing
  }
}


/* =========================================================================
   2. HELPERS
   ========================================================================= */
function limit(value) {            // keep a number between 0 and 1
  if (value < 0) {
    return 0;
  } else if (value > 1) {
    return 1;
  } else {
    return value;
  }
}

function between(a, b, amount) {   // a number between a and b (amount 0 → a, 1 → b)
  return a + (b - a) * amount;
}

function smooth(t) {               // slow at the start and the end, faster in the middle
  return t * t * (3 - 2 * t);
}

function twoDigits(n) {            // 7 → "07"
  if (n < 10) {
    return '0' + n;
  } else {
    return '' + n;
  }
}

function clockText(minutes) {      // 27 minutes after 20:00 → "20:27"
  const total = 20 * 60 + minutes;
  return twoDigits(Math.floor(total / 60)) + ':' + twoDigits(total % 60);
}


/* =========================================================================
   3. PAGE ELEMENTS
   ========================================================================= */
const stage    = document.getElementById('stage');
const viewport = document.getElementById('viewport');
const timeline = document.getElementById('timeline');
const clock    = document.getElementById('clock');
const readout  = document.getElementById('readout');
const icon     = document.getElementById('icon');

/* scale the 1440 × 900 design to fit the window */
function fit() {
  const scale = Math.min(viewport.clientWidth / 1440, viewport.clientHeight / 900);
  stage.style.transform = 'scale(' + scale + ')';
}
window.addEventListener('resize', fit);
fit();

/* the 17 photos of the opening flower: images/flower_01.png … flower_17.png */
const photos = [];
const photoShape = [];             // width ÷ height of each photo
for (let i = 1; i <= 17; i++) {
  const file = 'images/flower_' + twoDigits(i) + '.png';
  photos.push(file);
  photoShape.push(1);

  const preload = new Image();     // load every photo now, so changing them is instant
  const index = i - 1;
  preload.onload = function () {
    photoShape[index] = preload.naturalWidth / preload.naturalHeight;
    drawNight();
  };
  preload.src = file;
}

/* which photo goes with which openness (the same picks as in Figma) */
const keyOpen  = [0, 0.26, 0.49, 0.63, 0.87, 1];
const keyPhoto = [1, 3,    6,    8,    13,   17];

function photoNumberFor(open) {
  for (let i = 1; i < keyOpen.length; i++) {
    if (open <= keyOpen[i]) {
      const amount = (open - keyOpen[i - 1]) / (keyOpen[i] - keyOpen[i - 1]);
      return between(keyPhoto[i - 1], keyPhoto[i], amount);   // e.g. 4.5 = halfway between photo 4 and 5
    }
  }
  return 17;
}

/* stars that appear at full bloom (positions from the 100% screen in Figma) */
const stars = [[936, 231, 4], [932, 102, 4], [740, 102, 4], [1120, 493, 7],
               [1058, 600, 7], [619, 825, 7], [407, 595, 4], [466, 161, 4]];
let starsHTML = '';
for (let i = 0; i < stars.length; i++) {
  starsHTML += '<i style="left:' + stars[i][0] + 'px;top:' + stars[i][1] + 'px;'
             + 'width:' + stars[i][2] + 'px;height:' + stars[i][2] + 'px"></i>';
}
document.getElementById('stars').innerHTML = starsHTML;


/* =========================================================================
   4. SCREENS — show one, hide the other two
   ========================================================================= */
const screenNames = ['bud', 'night', 'wilt', 'about'];
let currentScreen = 'bud';         // which screen is showing now

function showScreen(name) {
  currentScreen = name;
  for (let i = 0; i < screenNames.length; i++) {
    const screen = document.getElementById(screenNames[i] + 'Screen');
    if (screenNames[i] === name) {
      screen.classList.remove('hidden');
    } else {
      screen.classList.add('hidden');
    }
  }
}


/* =========================================================================
   5. COUNTDOWN on the Bud screen — counts down to Jul 17, 2027, 20:00 in New York
   ========================================================================= */
const bloomNight = new Date('2027-07-17T20:00:00-04:00');

function drawCountdown() {
  let minutesLeft = Math.floor((bloomNight - new Date()) / 60000);
  if (minutesLeft < 0) {
    minutesLeft = 0;
  }
  const days = Math.floor(minutesLeft / (60 * 24));
  const hours = Math.floor(minutesLeft / 60) % 24;
  const mins = minutesLeft % 60;
  document.getElementById('countdown').innerHTML =
    'BLOOMS IN ≈ ' + twoDigits(days) + ' D &nbsp;' + twoDigits(hours) + ' H &nbsp;' + twoDigits(mins) + ' M';
}


/* =========================================================================
   6. DRAWING THE NIGHT — everything follows the timeline
   ========================================================================= */
function drawPhoto(img, number, opacity, height) {
  const file = photos[number - 1];
  if (img.getAttribute('src') !== file) {
    img.setAttribute('src', file);
  }
  const width = height * photoShape[number - 1];
  img.style.width = width + 'px';
  img.style.height = height + 'px';
  img.style.left = (720 - width / 2) + 'px';      // centred on the page
  img.style.top = (390 - height / 2) + 'px';
  img.style.opacity = opacity;
}

function drawIcon(open) {
  // the icon opens a little later than the photo: at 26% it is still a bud on its stem,
  // at 49% it is already an open star (as in Figma)
  const iconOpen = smooth(limit((open - 0.2) / 0.3));
  const s = smooth(iconOpen);
  const stem = '<path d="M0 0 C -12 60, 10 130, 0 200" stroke="#3F5E45" stroke-width="12" '
             + 'fill="none" stroke-linecap="round" opacity="' + limit(1 - iconOpen * 4) + '"/>';
  icon.innerHTML = stem + flowerSVG(iconOpen, 0);

  // zoom: a tall bud with its stem → a round open flower
  const size = between(590, 1050, s);
  const centerY = between(-85, 0, s);
  icon.setAttribute('viewBox', (-size / 2) + ' ' + (centerY - size / 2) + ' ' + size + ' ' + size);

  // sit just after "BLOOM 26%"
  icon.style.left = (readout.offsetLeft + readout.offsetWidth + 14) + 'px';
}



/* notes about the flower (top-left): a new one for each part of the night
   [the minute it starts, the text]  — 0 = 20:00, 105 = 21:45 full bloom, 210 = 23:30 */
const notes = [
  [0,   'All evening, the bud hangs down from its flat green stem. Just before it opens, the flower tube slowly lifts upward. That is the sign that tonight is the night.'],
  [20,  'First, the reddish-purple outer layer peels back. Then more than twenty petals, white as snow, begin to unfold one by one.'],
  [50,  'As the petals open, the flower releases its scent. It blooms only in the dark, and it will be gone before morning.'],
  [80,  'The name Epiphyllum comes from Greek: epi, “upon”, and phyllon, “leaf”. The flowers seem to grow from leaves, but those “leaves” are really flat stems.'],
  [FULL, 'Fully open, the flower is 25 to 30 cm long. In Chinese it has a nickname: “beauty under the moon”.'],
  [CLOSING, 'One or two hours after it opens fully, the flower starts to close. From the first petal to the last, the whole show lasts only about four hours.'],
  [180, 'In Chinese, tán huā yí xiàn (昙花一些), “the cereus appears once”, describes something beautiful that is gone almost as soon as it appears.']
];

function noteFor(minutes) {        // the last note whose start time has passed
  let text = notes[0][1];
  for (let i = 0; i < notes.length; i++) {
    if (minutes >= notes[i][0]) {
      text = notes[i][1];
    }
  }
  return text;
}

let shownNote = '';
function drawNote(minutes) {       // fade out, change the text, fade back in
  const text = noteFor(minutes);
  if (text !== shownNote) {
    shownNote = text;
    const note = document.getElementById('note');
    note.style.opacity = 0;
    setTimeout(function () {
      note.textContent = text;
      note.style.opacity = '';     // back to the opacity in style.css
    }, 350);
  }
}

function drawNight() {
  const minutes = Number(timeline.value);         // 0 – 210 minutes after 20:00
  const open = openness(minutes);

  // 1. the timeline: colour the part of the night that has passed
  timeline.style.setProperty('--p', (minutes / CLOSED * 100) + '%');

  // 2. the flower photo: the two nearest photos, the second fading in; it grows as it opens
  const number = photoNumberFor(open);
  const first = Math.floor(number);
  const second = Math.min(17, first + 1);
  const height = between(260, 640, open);
  drawPhoto(document.getElementById('photoA'), first, 1, height);
  drawPhoto(document.getElementById('photoB'), second, number - first, height);

  // 3. the clock: thin when the flower is closed, bold when it is fully open
  clock.textContent = clockText(minutes);
  clock.style.fontWeight = Math.round(100 + 600 * smooth(open));   // 100 → 700

  // 4. BLOOM % and the small flower icon after it
  const percent = Math.round(open * 100);
  readout.textContent = 'BLOOM ' + percent + '%';
  drawIcon(open);

  // 5. status, scent and temperature
  const closing = minutes >= CLOSING;
  let status = '';
  if (closing) {
    status = '● LIVE — CLOSING';
  } else if (percent >= 100) {
    status = '● LIVE — IN FULL BLOOM';
  } else {
    status = '● LIVE — OPENING';
  }
  document.getElementById('statusWord').textContent = status;

  let scent = '';
  if (closing) {
    scent = 'FADING';
  } else if (open < 0.3) {
    scent = 'FAINT';
  } else if (open < 0.7) {
    scent = 'RISING';
  } else {
    scent = 'STRONG';
  }
  const temp = Math.round(23.4 - 3 * minutes / CLOSED);   // the night cools down a little
  document.getElementById('meta').innerHTML = 'SCENT: ' + scent + ' &nbsp;·&nbsp; TEMP: ' + temp + '°C';

  // 6. the note about the flower (top-left) changes with the night
  drawNote(minutes);

  // 7. at full bloom: the stars appear and the description dims a little
  let full = 0;
  if (percent >= 100) {
    full = 1;
  }
  document.getElementById('stars').style.opacity = full;
  document.getElementById('fading').style.opacity = 1 - 0.35 * full;
  timeline.style.opacity = 1 - 0.7 * full;        // the timeline dims to 30%, as in Figma
}


/* =========================================================================
   7. INTERACTION — event listeners
   ========================================================================= */



/* drag the dot on the timeline: redraw the night for that moment */
timeline.addEventListener('input', function () {
  stopReplay();                    // dragging stops the replay
  drawNight();
});

/* Bud → Night: click the countdown, or "Come wait with us, or watch it here." */
function startNight() {
  stopReplay();
  timeline.value = 0;              // the night starts at 20:00
  drawNight();
  showScreen('night');
}
document.getElementById('countdown').addEventListener('click', startNight);
document.getElementById('enter').addEventListener('click', startNight);

/* Wilt → Night: replay the whole night in 30 seconds, then back to Wilt */
let replayTimer = null;
let replayMinutes = 0;

function stopReplay() {
  if (replayTimer !== null) {
    clearInterval(replayTimer);
    replayTimer = null;
  }
}

document.getElementById('replay').addEventListener('click', function () {
  startNight();
  replayMinutes = 0;
  // every 0.1 s move 0.7 minutes forward: 210 minutes in 300 steps = 30 s
  replayTimer = setInterval(function () {
    replayMinutes = replayMinutes + CLOSED / 300;
    if (replayMinutes >= CLOSED) {
      replayMinutes = CLOSED;
      stopReplay();
      setTimeout(function () { showScreen('wilt'); }, 1200);
    }
    timeline.value = Math.round(replayMinutes);
    drawNight();
  }, 100);
});

/* ABOUT in the top nav (on every screen): show the About page */
const aboutLinks = document.getElementsByClassName('about-link');
for (let i = 0; i < aboutLinks.length; i++) {
  aboutLinks[i].addEventListener('click', function () {
    showScreen('about');
  });
}

/* the title "One Night Bloom" (top-right): the next screen — Bud → Night → Wilt → Bud, and About → Bud */
document.getElementById('home').addEventListener('click', function () {
  stopReplay();
  if (currentScreen === 'bud') {
    startNight();
  } else if (currentScreen === 'night') {
    showScreen('wilt');
  } else {
    showScreen('bud');
  }
});

/* start: the Bud screen with a live countdown (updated every 10 seconds) */
drawCountdown();
setInterval(drawCountdown, 10000);
drawNight();
showScreen('bud');

/* the fonts load a moment later: redraw so the icon sits right after the text */
document.fonts.ready.then(drawNight);


/* =========================================================================
   FLOWER DRAWING — flat graphic used for the small icon (you can skip this part)
   ========================================================================= */
// Night-blooming cereus — flat graphic style (cream ellipse petals, brown sepals, yellow-tipped stamens),
// but the SHAPE follows a real bloom: side-view bud → turns to face you → white cup → sepals fling back → flat star.
// o = openness 0..1, wm = wilt 0..1. Base of the flower at (0,0). At o = 1 it is exactly the original flat front view.
function flowerSVG(o, wm) {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixHex = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], t)).toString(16).padStart(2, '0')).join('');
  const R = Math.PI / 180, f = v => v.toFixed(2);
  const alpha = lerp(lerp(90, 0, sm(0, .5, o)), -80, wm) * R;          // 90 = side view (bud up), 0 = facing you, -80 = hanging
  const ca = Math.cos(alpha), sa = Math.sin(alpha);
  const proj = (phi, th, L) => {
    const x = Math.sin(phi) * Math.cos(th), y = Math.sin(phi) * Math.sin(th), z = Math.cos(phi);
    const y2 = y * ca + z * sa, z2 = -y * sa + z * ca;
    return [x * L, -y2 * L, z2];
  };
  const LAYERS = [
    { n: 10, L: 370, r: 9,  wC: 1.0, off: 18, phi: [8, 90], win: [.25, .7], bw: [.12, .26], col: ['#6B3F35', '#7A4B3E', '#7A4B3E', '#7A4B3E'], op: [1, .75, .9], bias: [.3, -.5] },
    { n: 14, L: 340, r: 36, wC: 1.4, off: 0,  phi: [4, 90], win: [.08, .8],  col: ['#E3D5BF', '#F3ECDC', '#CFC3A8', '#A89A7E'], op: [1, .92, .85], bias: [0, 0] },
    { n: 12, L: 220, r: 30, wC: 1.3, off: 15, phi: [3, 90], win: [.15, .95], col: ['#C9B497', '#FFFCF4', '#A89A7E', '#CFC3A8'], op: [.6, .95, .85], bias: [.05, .1] },
  ];
  const parts = [];
  for (const Ly of LAYERS) for (let i = 0; i < Ly.n; i++) {
    const t = sm(Ly.win[0], Ly.win[1], o);
    const th = (90 - i / Ly.n * 360 - Ly.off) * R;
    const phi = lerp(lerp(Ly.phi[0], Ly.phi[1], t), 30, wm) * R;
    const L = Ly.L * lerp(1, .52, wm), w = Ly.r * lerp(Ly.wC, 1, t) * lerp(1, .45, wm);
    const [X, Y, z] = proj(phi, th, L);
    const l = Math.max(1, Math.hypot(X, Y)), ang = Math.atan2(X, -Y) / R;
    const fill = mixHex(mixHex(Ly.col[0], Ly.col[1], t), Ly.col[i % 2 ? 3 : 2], wm);
    const op = lerp(lerp(Ly.op[0], Ly.op[1], t), Ly.op[2], wm);
    const bt = Ly.bw ? sm(Ly.bw[0], Ly.bw[1], o) : t;
    parts.push({ z: z + lerp(Ly.bias[0], Ly.bias[1], bt), s: `<ellipse cx="0" cy="${f(-l / 2)}" rx="${f(w)}" ry="${f(l / 2)}" transform="rotate(${f(ang)})" fill="${fill}" fill-opacity="${op.toFixed(3)}"/>` });
  }
  // white cup + stamens with yellow tips + pistil, as in the original bloom
  const so = sm(.2, .45, o) * (1 - wm);
  if (so > .01) {
    const cr = 58 * sm(.3, .9, o);
    let s = `<g opacity="${so.toFixed(3)}"><circle cx="0" cy="0" r="${f(cr)}" fill="#FFFFFF"/>`;
    const ph = lerp(5, 90, sm(.15, .9, o)) * R;
    for (let i = 0; i < 22; i++) {
      const [X, Y] = proj(ph, i / 22 * 360 * R, 92 + (i % 3) * 14);
      s += `<line x1="0" y1="0" x2="${f(X)}" y2="${f(Y)}" stroke="#E8DCA0" stroke-width="1.5"/><circle cx="${f(X)}" cy="${f(Y)}" r="3.5" fill="#EFCF6A"/>`;
    }
    const [px, py] = proj(ph, Math.atan2(138, 45), 145);
    s += `<line x1="0" y1="0" x2="${f(px)}" y2="${f(py)}" stroke="#F6F0D8" stroke-width="2.5"/>`;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s += `<circle cx="${f(px + Math.cos(a) * 7)}" cy="${f(py + Math.sin(a) * 7)}" r="3" fill="#FFF8E0"/>`; }
    parts.push({ z: 5, s: s + '</g>' });
  }
  // calyx knob at the base (green on the bud, brown when wilted)
  const ko = (1 - sm(.12, .28, o)) * (1 - wm) + wm;
  if (ko > .01) parts.push({ z: 6, s: `<ellipse cx="0" cy="0" rx="${f(lerp(26, 18, wm))}" ry="18" fill="${mixHex('#4D6B50', '#8E7F66', wm)}" opacity="${ko.toFixed(3)}"/>` });
  parts.sort((a, b) => a.z - b.z);
  return parts.map(p => p.s).join('');
}
