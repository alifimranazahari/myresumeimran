// Pictures come from your website's "images" folder
const gambar = [['ular','🐍'],['scuba','🤿'],['firedrill2','🚒'],['DIT','🎓'],['friends','👫'],['friends2','💖'],['poli','🏫'],['bangi','🎡']];
const $ = id => document.getElementById(id);
let dibuka, pasangan, cuba, masa, jam;

// Preload the pictures
const simpanan = gambar.map(([nama]) => { const i = new Image(); i.src = `../images/${nama}.jpeg`; return i; });

// Flip a card: shrink, swap content, grow
async function pusing(kad, tukar) {
  await kad.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 130, easing: 'ease-in', fill: 'forwards' }).finished;
  tukar();
  kad.getAnimations().forEach(a => a.cancel());
  kad.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 160, easing: 'ease-out' });
}

let preview;

function mula() {
  clearInterval(jam);
  clearTimeout(preview);
  jam = null; dibuka = []; pasangan = 0; cuba = 0; masa = 0;
  $('cuba').textContent = 0; $('masa').textContent = 0;
  $('rekod').textContent = localStorage.getItem('padanRekod') || '-';
  $('tahniah')?.remove();
  $('papan').innerHTML = '';
  [...gambar, ...gambar].sort(() => Math.random() - 0.5).forEach(([nama, emoji]) => {
    const kad = document.createElement('button');
    kad.className = 'kad';
    kad.textContent = '?';
    kad.dataset.buka = 'ya'; // locked until Start
    kad.onclick = () => buka(kad, nama, emoji);
    kad.gambar = [nama, emoji];
    $('papan').appendChild(kad);
  });
}

// Show every card for 2 seconds, then flip them back
function start() {
  mula();
  $('mula').textContent = 'Restart';
  const kad = [...document.querySelectorAll('.kad')];
  kad.forEach(k => {
    const [nama, emoji] = k.gambar;
    const img = new Image();
    img.src = `../images/${nama}.jpeg`;
    img.alt = nama;
    img.onerror = () => img.replaceWith(emoji);
    pusing(k, () => { k.replaceChildren(img); k.classList.add('buka'); });
  });
  preview = setTimeout(() => kad.forEach(k => pusing(k, () => {
    k.textContent = '?';
    k.classList.remove('buka');
    delete k.dataset.buka;
  })), 2000);
}

function buka(kad, nama, emoji) {
  if (dibuka.length === 2 || kad.dataset.buka) return;
  kad.dataset.buka = 'ya';
  if (!jam) jam = setInterval(() => $('masa').textContent = ++masa, 1000);
  const img = new Image();
  img.src = `../images/${nama}.jpeg`;
  img.alt = nama;
  img.onerror = () => img.replaceWith(emoji);
  const siap = pusing(kad, () => { kad.replaceChildren(img.complete && !img.naturalWidth ? emoji : img); kad.classList.add('buka'); });
  dibuka.push({ kad, nama });
  if (dibuka.length < 2) return;

  $('cuba').textContent = ++cuba;
  const [a, b] = dibuka;
  if (a.nama === b.nama) {
    siap.then(() => [a.kad, b.kad].forEach(k => {
      k.classList.add('jadi');
      k.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], 300);
    }));
    dibuka = [];
    if (++pasangan === gambar.length) menang();
  } else {
    const semasa = dibuka;
    setTimeout(() => {
      if (dibuka !== semasa) return;
      Promise.all(semasa.map(x => pusing(x.kad, () => { x.kad.textContent = '?'; x.kad.classList.remove('buka'); delete x.kad.dataset.buka; })))
        .then(() => { if (dibuka === semasa) dibuka = []; });
    }, 800);
  }
}

function menang() {
  clearInterval(jam);
  const lama = Number(localStorage.getItem('padanRekod')) || Infinity;
  if (cuba < lama) localStorage.setItem('padanRekod', cuba);
  $('rekod').textContent = Math.min(cuba, lama);
  setTimeout(() => $('papan').insertAdjacentHTML('afterend', '<p class="info" id="tahniah">You win! 🎉</p>'), 300);
}

$('mula').onclick = start;
mula();