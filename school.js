const toggle = document.querySelector('.hamburger');
const menu = document.querySelector('#menu');
function setMenu(open) {
  menu.inert = !open;
  menu.classList.toggle('active', open);
  toggle.classList.toggle('active', open);
  toggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
  document.querySelectorAll('main, header, footer').forEach(el => el.inert = open);
  if (!open) toggle.focus({preventScroll: true});
}
toggle.onclick = () => setMenu(menu.inert);
menu.onclick = () => setMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.inert) setMenu(false);
});
matchMedia('(min-width: 769px)').onchange = () => {
  if (!menu.inert) setMenu(false);
};
document.querySelectorAll('.nav a, #menu a').forEach(link => {
  if (link.pathname === location.pathname) link.setAttribute('aria-current', 'page');
});

const header = document.querySelector('.header');
function updateHeader() {
  header.classList.toggle('solid', scrollY > 32);
}
updateHeader();
addEventListener('scroll', updateHeader, {passive:true});

const replay = document.querySelector('.replay');
if (replay) {
  const choices = document.querySelectorAll('.choices button');
  const slider = replay.querySelector('input');
  const playbackRate = 3;
  const play = replay.querySelector('button');
  const clock = replay.querySelector('.controls span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const gapLabel = replay.querySelector('.race-gap b');
  const lanes = Array.from(replay.querySelectorAll('.lane'), lane => {
    const track = lane.querySelector('.track');
    track.append(document.querySelector('#sprinter').content.cloneNode(true));
    return {
      track, time:lane.querySelector('span'), distance:lane.querySelector('b'),
      body:track.querySelector('.body'), limbs:track.querySelectorAll('.runner > g > path')
    };
  });
  let before, after, frame;

  // One stride, right-facing. Each pose gives knee, ankle, toe, elbow, wrist.
  const poses = [
    [40,45, 38,59, 43,60, 23,24, 30,33],
    [37,46, 28,59, 33,60, 22,22, 29,31],
    [28,48, 17,57, 21,60, 25,26, 34,30],
    [21,45, 9,53, 12,57, 32,30, 42,27],
    [20,45, 7,40, 7,45, 42,30, 50,23],
    [25,47, 12,39, 11,44, 46,27, 51,17],
    [35,46, 22,40, 21,45, 46,26, 50,15],
    [44,36, 32,45, 35,49, 39,30, 49,26],
    [45,34, 39,48, 44,49, 32,30, 42,32],
    [44,39, 45,54, 50,55, 27,27, 36,33]
  ];
  function pose(lane, phase) {
    const lift = 1.5 * Math.cos((phase - 1) * Math.PI * 2 / 5);
    lane.body.setAttribute('transform', 'translate(0 '+ lift +')');
    for (let side = 0; side < 2; side++) {
      const step = (phase + side * 5) % 10;
      const i = Math.floor(step);
      const next = poses[(i+1)%10];
      const [kx,ky,ax,ay,tx,ty,ex,ey,wx,wy] =
        poses[i].map((v,j) => v + (next[j]-v)*(step-i));
      lane.limbs[side*2].setAttribute('d', `M30 ${34+lift} L${kx} ${ky} ${ax} ${ay} ${tx} ${ty}`);
      lane.limbs[side*2+1].setAttribute('d', `M36 ${18+lift} L${ex} ${ey} ${wx} ${wy}`);
    }
  }

  function draw(t) {
    t = Math.round(t * 100) / 100;
    slider.value = t;
    clock.textContent = t.toFixed(2) + ' 秒';
    const distances = [before, after].map(time => 50 * (t / time));
    lanes.forEach((lane,i) => {
      const meters = distances[i];
      lane.track.style.setProperty('--x', meters*2 + '%');
      lane.distance.textContent = meters.toFixed(1) + ' m';
      pose(lane, reducedMotion.matches ? 3 : meters * 10 / 3.2);
    });
    gapLabel.textContent = (distances[1]-distances[0]).toFixed(1) + ' m';
    slider.setAttribute('aria-valuetext', clock.textContent + '、更新前 ' +
      lanes[0].distance.textContent + '、更新後 ' + lanes[1].distance.textContent);
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    play.textContent = '▶ 再生';
  }
  function select(button) {
    pause();
    choices.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    before = Number(button.dataset.before);
    after = Number(button.dataset.after);
    lanes[0].time.textContent = before.toFixed(2) + '秒';
    lanes[1].time.textContent = after.toFixed(2) + '秒';
    slider.max = after;
    const gap = (50 * (1 - after / before)).toFixed(1);
    replay.querySelector('.margin').textContent =
      (before - after).toFixed(2) + '秒の短縮で、ゴール時の差は約' + gap + 'm。';
    draw(after);
  }
  play.onclick = () => {
    if (frame) return pause();
    const offset = +slider.value === after ? 0 : +slider.value;
    const start = performance.now();
    play.textContent = 'Ⅱ 停止';
    function tick(now) {
      const t = Math.min(after, offset + Math.max(0, now - start) * playbackRate / 1000);
      draw(t);
      if (t >= after) pause();
      else frame = requestAnimationFrame(tick);
    }
    tick(start);
  };
  slider.oninput = () => { pause(); draw(+slider.value); };
  choices.forEach(b => b.onclick = () => select(b));
  document.querySelectorAll('a[href="#results"]').forEach(link => {
    link.addEventListener('click', () => select(choices[0]));
  });
  reducedMotion.addEventListener('change', () => draw(+slider.value));
  select(choices[0]);
  replay.hidden = false;
}
