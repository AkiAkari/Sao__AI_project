'use strict';

/* ═══════════════════════════════════════════════════════════
   НАСТРОЙКИ — здесь меняются тексты, картинки, видео и баланс
   ═══════════════════════════════════════════════════════════ */
const CONFIG = {
  text: {
    title1: 'ASCENT BLADE',
    title2: 'Fall of the Eternal Seal',
    systemTitle: 'ETERNAL SEAL',   // надпись в фиолетовой плашке на экране 3
    question: 'Сразиться со Стражем?',
    heroName: 'HERO',
    bossName: 'FLOOR GUARDIAN',
    bossLevel: 'LV 75',
    introLabel: 'Видео: герой узнаёт, кто на самом деле босс этажа',
    victoryLabel: 'Видео: победа, этаж пройден'
  },

  // Пути к файлам. Пустая строка = показывается заглушка.
  assets: {
    aincradBg: '',      // фото Айнкрада (экраны 1, 2, 6)
    bossBg: '',         // фон с боссом (экраны 3, 4, 5)
    bossAttackBg: '',   // гифка атаки босса
    introVideo: '',     // видео экрана 2
    victoryVideo: ''    // видео экрана 6
  },

  placeholderVideoSeconds: 7,
  hpBarReference: 1000, // полная шкала игрока = 1000 HP (в сложном режиме отображается 500 / 1000)

  // Цвета шкалы HP: зелёный → жёлтый → красный
  hpColors: {
    warnBelow: 0.5,   // доля HP, ниже которой шкала жёлтая
    critBelow: 0.2,   // доля HP, ниже которой шкала красная
    basis: 'bar'      // 'own' — от максимума персонажа (в сложном 500 = 100%)
                      // 'bar' — от всей шкалы (в сложном старт сразу жёлтый)
  },

  difficulties: {
    easy: {
      label: 'ЛЕГКО',
      playerHp: 1000, bossHp: 2000,
      attackDmg: 50,
      skillDmg: 100, skillCd: 2,
      ultDmg: 300, ultCd: 5, ultTime: 4000,
      defendBlock: 0.70,
      bossAtkDmg: 80,
      bossSpecialDmg: 200, bossSpecialEvery: 4,
      parryWindow: 1500
    },
    hard: {
      label: 'СЛОЖНО',
      playerHp: 500, bossHp: 2000,
      attackDmg: 50,
      skillDmg: 100, skillCd: 2,
      ultDmg: 300, ultCd: 5, ultTime: 3000,
      defendBlock: 0.50,
      bossAtkDmg: 100,
      bossSpecialDmg: 250, bossSpecialEvery: 3,
      parryWindow: 800
    }
  }
};

/* ═══════════════ Утилиты ═══════════════ */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let token = 0; // увеличивается при смене экрана — отменяет «зависшие» асинхронные цепочки
class Cancel extends Error {}
const sleep = ms => {
  const t = token;
  return new Promise((res, rej) => setTimeout(() => (t === token ? res() : rej(new Cancel())), ms));
};

/* ═══════════════ Ассеты и тексты ═══════════════ */
function applyAssets() {
  $$('[data-asset]').forEach(el => {
    const src = CONFIG.assets[el.dataset.asset];
    if (src) {
      el.style.backgroundImage = `url("${src}")`;
      el.classList.add('has-img');
    }
  });
  const bossTpl = $('#tplBoss');
  $$('.boss-holder').forEach(h => h.appendChild(bossTpl.content.cloneNode(true)));

  const T = CONFIG.text;
  $('#titleLine1').textContent = T.title1;
  $('#titleLine2').textContent = T.title2;
  $('#sysTitle').textContent = T.systemTitle;
  $('#choiceQ').textContent = T.question;
  $('#heroName').textContent = T.heroName;
  $('#bossName').textContent = T.bossName;
  $('#bossLv').textContent = T.bossLevel;
}

/* ═══════════════ Экраны ═══════════════ */
let activeVideo = null;

function show(id) {
  token++;
  resetBattleUI();
  if (activeVideo) { activeVideo.stop(); activeVideo = null; }
  $$('.screen').forEach(s => s.classList.remove('active'));
  $('#' + id).classList.add('active');
}

/* ═══════════════ Видео (с заглушкой) ═══════════════ */
function mountVideo(box, src, label, onEnd) {
  box.innerHTML = '';
  let done = false, timer = null, vid = null;

  const cleanup = () => {
    clearTimeout(timer);
    if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
  };
  const finish = () => {
    if (done) return;
    done = true; cleanup(); onEnd();
  };
  const placeholder = () => {
    if (done) return;
    cleanup();
    box.innerHTML = '';
    const ph = document.createElement('div');
    ph.className = 'video-ph';
    ph.innerHTML = '<div class="play-ico">▶</div><p>ЗДЕСЬ ВИДЕО</p><strong></strong><div class="ph-progress"><i></i></div>';
    $('strong', ph).textContent = label;
    box.appendChild(ph);
    const bar = $('i', ph);
    const sec = CONFIG.placeholderVideoSeconds;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.style.transitionDuration = sec + 's';
      bar.style.width = '100%';
    }));
    timer = setTimeout(finish, sec * 1000);
  };

  if (src) {
    vid = document.createElement('video');
    vid.src = src;
    vid.playsInline = true;
    vid.controls = false;
    vid.autoplay = true;
    vid.onended = finish;
    vid.onerror = placeholder;
    box.appendChild(vid);
    vid.play().catch(() => {
      vid.muted = true;
      vid.play().catch(placeholder);
    });
  } else {
    placeholder();
  }
  return { skip: finish, stop() { done = true; cleanup(); } };
}

/* ═══════════════ Поток экранов ═══════════════ */
function goTitle() { show('s1'); }

function goIntro() {
  show('s2');
  activeVideo = mountVideo($('#introVideo'), CONFIG.assets.introVideo, CONFIG.text.introLabel, goChoice);
}

function goChoice() { show('s3'); }

function goVictory() {
  show('s6');
  $('#s6').classList.remove('ended');
  $('#victoryActions').classList.remove('show');
  activeVideo = mountVideo($('#victoryVideo'), CONFIG.assets.victoryVideo, CONFIG.text.victoryLabel, () => {
    $('#s6').classList.add('ended');
    $('#victoryActions').classList.add('show');
  });
}

function goDefeat() { show('s7'); }

/* ═══════════════ Состояние боя ═══════════════ */
let S = null, cfg = null;
const arena = () => $('#arena');
const hand  = () => $('#hand');

function startBattle(diff) {
  show('sBattle');
  cfg = CONFIG.difficulties[diff];
  S = {
    diff, pHp: cfg.playerHp, bHp: cfg.bossHp,
    turn: 1, bossTurn: 0,
    cdSkill: 0, cdUlt: 0,
    defending: false, busy: false
  };
  $('#sBattle').dataset.diff = diff;
  $('#bossHolder').className = 'boss-holder';
  $('#battleLog').textContent = 'Бой начался. Выбери действие.';
  $('#hintAttack').textContent = `-${cfg.attackDmg} HP`;
  $('#hintSkill').textContent  = `-${cfg.skillDmg} HP`;
  $('#hintUlt').textContent    = `-${cfg.ultDmg} HP`;
  $('#hintDefend').textContent = `блок ${Math.round(cfg.defendBlock * 100)}%`;
  renderBars(true);
  renderButtons();
  lockActions(false);
}

function resetBattleUI() {
  const sb = $('#sBattle');
  if (!sb) return;
  sb.classList.remove('boss-turn');
  $('#parryQte').classList.remove('show', 'special');
  $('#ultQte').classList.remove('show');
  $('#turnBanner').classList.remove('show', 'special');
  $('#fxLayer').innerHTML = '';
  hand().className = 'hand';
  ultHandler = null;
}

/* ═══════════════ Отрисовка ═══════════════ */
// hp — текущее HP, ownMax — максимум персонажа, ref — масштаб шкалы (то, что пишется после «/»)
function setBar(sel, hp, ownMax, ref, instant) {
  const root = $(sel);
  const fill = $('.hp-fill', root), ghost = $('.hp-ghost', root);
  const pct = Math.max(0, hp / ref * 100) + '%';
  if (instant) {
    fill.style.transition = ghost.style.transition = 'none';
    fill.style.width = ghost.style.width = pct;
    void fill.offsetWidth;
    fill.style.transition = ghost.style.transition = '';
  } else {
    fill.style.width = pct;
    ghost.style.width = pct;
  }
  const C = CONFIG.hpColors;
  const ratio = C.basis === 'bar' ? hp / ref : hp / ownMax;
  fill.className = 'hp-fill' + (ratio <= C.critBelow ? ' crit' : ratio <= C.warnBelow ? ' warn' : '');
  $('.hp-num', root).textContent = `${Math.max(0, hp)} / ${ref}`;
}

function renderBars(instant) {
  setBar('.hp-boss',   S.bHp, cfg.bossHp,   cfg.bossHp,            instant);
  setBar('.hp-player', S.pHp, cfg.playerHp, CONFIG.hpBarReference, instant);
}

function renderButtons() {
  $('#turnLabel').textContent = 'TURN ' + S.turn;
  const skill = $('[data-act="skill"]'), ult = $('[data-act="ult"]');
  skill.disabled = S.cdSkill > 0;
  ult.disabled = S.cdUlt > 0;
  $('#hintSkill').textContent = S.cdSkill > 0 ? `перезарядка: ${S.cdSkill}` : `-${cfg.skillDmg} HP`;
  $('#hintUlt').textContent   = S.cdUlt   > 0 ? `перезарядка: ${S.cdUlt}`   : `-${cfg.ultDmg} HP`;
}

function lockActions(v) { $('#actions').classList.toggle('locked', v); }
function log(msg) { $('#battleLog').textContent = msg; }

function banner(text, special) {
  const b = $('#turnBanner');
  b.textContent = text;
  b.classList.toggle('special', !!special);
  b.classList.add('show');
}
function hideBanner() { $('#turnBanner').classList.remove('show'); }

/* ═══════════════ Эффекты ═══════════════ */
function floatText(text, color, x, y, big) {
  const el = document.createElement('div');
  el.className = 'float-text' + (big ? ' big' : '');
  el.textContent = text;
  el.style.color = color;
  el.style.left = x + '%';
  el.style.top = y + '%';
  $('#fxLayer').appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

function slashFx(kind) {
  const n = { attack: 1, skill: 3, ult: 6 }[kind];
  const color = { attack: '#ffffff', skill: '#5ad7ff', ult: '#ffd54a' }[kind];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div');
    s.className = 'slash';
    const rot = n === 1 ? -35 : -60 + i * (120 / (n - 1));
    s.style.setProperty('--rot', rot + 'deg');
    s.style.animationDelay = (i * 90) + 'ms';
    s.style.background = `linear-gradient(90deg,transparent,${color},transparent)`;
    s.style.boxShadow = `0 0 12px ${color}`;
    $('#fxLayer').appendChild(s);
    setTimeout(() => s.remove(), 1000);
  }
}

function shake() {
  const a = arena();
  a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake');
  setTimeout(() => a.classList.remove('shake'), 420);
}

function bossHitAnim() {
  const h = $('#bossHolder');
  h.classList.add('hit');
  setTimeout(() => h.classList.remove('hit'), 280);
}

function vignette() {
  const v = $('#hitVignette');
  v.classList.remove('show'); void v.offsetWidth; v.classList.add('show');
}

/* ═══════════════ Урон ═══════════════ */
function damageBoss(dmg, big) {
  S.bHp = Math.max(0, S.bHp - dmg);
  renderBars();
  bossHitAnim();
  shake();
  floatText('-' + dmg, '#ffffff', 50, 26, big);
}

function damagePlayer(dmg) {
  S.pHp = Math.max(0, S.pHp - dmg);
  renderBars();
  vignette();
  shake();
  floatText('-' + dmg, '#ff5a6a', 50, 58, true);
}

/* ═══════════════ Ход игрока ═══════════════ */
const SWING = { attack: [330, 600], skill: [440, 800], ult: [720, 1200] };

async function strike(kind, dmg, msg) {
  log(msg);
  const [impact, total] = SWING[kind];
  const h = hand();
  h.classList.add('swing-' + kind);
  await sleep(impact);
  slashFx(kind);
  damageBoss(dmg, kind === 'ult');
  await sleep(total - impact);
  h.classList.remove('swing-' + kind);
}

async function playerAct(type) {
  if (!S || S.busy) return;
  if (type === 'skill' && S.cdSkill > 0) return;
  if (type === 'ult' && S.cdUlt > 0) return;
  S.busy = true;
  lockActions(true);
  S.defending = false;

  try {
    if (type === 'attack') {
      await strike('attack', cfg.attackDmg, 'Ты атакуешь мечом!');
    } else if (type === 'skill') {
      S.cdSkill = cfg.skillCd + 1;
      await strike('skill', cfg.skillDmg, '✦ SWORD SKILL! Серия ударов!');
    } else if (type === 'ult') {
      S.cdUlt = cfg.ultCd + 1;
      const mult = await ultQte();
      const dmg = Math.round(cfg.ultDmg * mult);
      await strike('ult', dmg,
        mult === 1 ? '★ УЛЬТА! Комбинация выполнена идеально!' : '★ УЛЬТА… комбинация сбита, урон снижен вдвое.');
    } else if (type === 'defend') {
      S.defending = true;
      log('Ты поднимаешь меч в защитной стойке.');
      hand().classList.add('guard');
      await sleep(600);
    }

    if (S.bHp <= 0) return await win();

    await bossTurn();
    hand().classList.remove('guard');

    if (S.pHp <= 0) return await lose();

    if (S.cdSkill > 0) S.cdSkill--;
    if (S.cdUlt > 0) S.cdUlt--;
    S.turn++;
    S.defending = false;
    S.busy = false;
    renderButtons();
    lockActions(false);
    log('Твой ход. Выбери действие.');
  } catch (e) {
    if (!(e instanceof Cancel)) throw e;
  }
}

/* ═══════════════ Ход босса ═══════════════ */
async function bossTurn() {
  S.bossTurn++;
  const special = S.bossTurn % cfg.bossSpecialEvery === 0;
  const raw = special ? cfg.bossSpecialDmg : cfg.bossAtkDmg;
  const boss = $('#bossHolder');

  $('#sBattle').classList.add('boss-turn');
  banner(special ? '⚠ СПЕЦУМЕНИЕ БОССА ⚠' : 'ХОД БОССА', special);
  log(special ? 'Страж готовит мощнейший удар!' : 'Страж атакует!');
  await sleep(800);

  let dmg, parried = false;
  if (S.defending) {
    dmg = Math.round(raw * (1 - cfg.defendBlock));
  } else {
    const res = await parryQte(cfg.parryWindow, special);
    parried = res === 'ok';
    dmg = parried ? 0 : raw;
    if (res === 'early') log('Слишком рано! Парирование не удалось.');
    if (res === 'late')  log('Не успел! Парирование не удалось.');
  }

  boss.classList.add('lunge');
  await sleep(380);

  if (parried) {
    slashFx('skill');
    floatText('PARRY!', '#5ad7ff', 50, 50, true);
    log('✨ Парирование! Урон полностью заблокирован.');
    shake();
  } else if (S.defending) {
    log(`🛡 Блок! Получено ${dmg} урона.`);
    damagePlayer(dmg);
  } else {
    log(`Удар достиг цели: -${dmg} HP.`);
    damagePlayer(dmg);
  }
  await sleep(600);

  boss.classList.remove('lunge');
  boss.classList.add('recoil');
  $('#sBattle').classList.remove('boss-turn');
  hideBanner();
  await sleep(450);
  boss.classList.remove('recoil');
}

/* ═══════════════ QTE: парирование ═══════════════ */
function parryQte(windowMs, special) {
  return new Promise(resolve => {
    const ov = $('#parryQte'), hint = $('#parryHint'), ring = $('#parryRing');
    ov.className = 'qte show' + (special ? ' special' : '');
    hint.textContent = 'ЖДИ СИГНАЛА…';
    ring.style.animation = 'none';
    ring.style.opacity = 0;

    let state = 'wait';
    const timers = [];
    const finish = r => {
      ov.removeEventListener('pointerdown', onTap);
      timers.forEach(clearTimeout);
      ov.classList.remove('show');
      resolve(r);
    };
    const onTap = e => {
      e.preventDefault();
      if (state === 'wait') {
        state = 'done';
        hint.textContent = 'СЛИШКОМ РАНО!';
        timers.push(setTimeout(() => finish('early'), 350));
      } else if (state === 'go') {
        state = 'done';
        finish('ok');
      }
    };
    ov.addEventListener('pointerdown', onTap);

    timers.push(setTimeout(() => {
      if (state !== 'wait') return;
      state = 'go';
      hint.textContent = 'ПАРИРУЙ!';
      ring.style.opacity = 1;
      void ring.offsetWidth;
      ring.style.animation = `ringIn ${windowMs}ms linear forwards`;
      timers.push(setTimeout(() => {
        if (state === 'go') { state = 'done'; finish('late'); }
      }, windowMs));
    }, 600 + Math.random() * 700));
  });
}

/* ═══════════════ QTE: ульта ═══════════════ */
let ultHandler = null;

function ultQte() {
  return new Promise(resolve => {
    const ov = $('#ultQte'), seqEl = $('#ultSeq'), bar = $('#ultTimerBar');
    const keys = ['↑', '↓', '←', '→'];
    const seq = Array.from({ length: 4 }, () => keys[Math.floor(Math.random() * 4)]);
    let idx = 0, over = false, timer = null;

    seqEl.innerHTML = '';
    seq.forEach(k => {
      const s = document.createElement('span');
      s.textContent = k;
      seqEl.appendChild(s);
    });
    const slots = $$('span', seqEl);
    slots[0].classList.add('cur');

    bar.style.transition = 'none';
    bar.style.width = '100%';
    void bar.offsetWidth;
    bar.style.transition = `width ${cfg.ultTime}ms linear`;
    bar.style.width = '0%';
    ov.classList.add('show');

    const finish = mult => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      ultHandler = null;
      setTimeout(() => { ov.classList.remove('show'); resolve(mult); }, 450);
    };

    ultHandler = k => {
      if (over) return;
      slots[idx].classList.remove('cur');
      if (k === seq[idx]) {
        slots[idx].classList.add('ok');
        idx++;
        if (idx >= seq.length) return finish(1);
        slots[idx].classList.add('cur');
      } else {
        slots[idx].classList.add('bad');
        finish(0.5);
      }
    };
    timer = setTimeout(() => finish(0.5), cfg.ultTime);
  });
}

/* ═══════════════ Победа / поражение ═══════════════ */
async function win() {
  log('Страж повержен!');
  await sleep(500);
  $('#bossHolder').classList.add('dying');
  await sleep(1300);
  goVictory();
}

async function lose() {
  log('Твои HP на нуле…');
  await sleep(900);
  goDefeat();
}

/* ═══════════════ Привязка событий ═══════════════ */
function bind() {
  $('#btnStart').addEventListener('click', goIntro);
  $('#btnSkipIntro').addEventListener('click', () => activeVideo && activeVideo.skip());
  $('#btnSkipVictory').addEventListener('click', () => activeVideo && activeVideo.skip());
  $$('.diff-card').forEach(b => b.addEventListener('click', () => startBattle(b.dataset.diff)));
  $$('.act').forEach(b => b.addEventListener('click', () => playerAct(b.dataset.act)));
  $$('.ult-pad button').forEach(b =>
    b.addEventListener('pointerdown', e => { e.preventDefault(); ultHandler && ultHandler(b.dataset.k); }));
  $('#btnAgain').addEventListener('click', goTitle);
  $('#btnRetry').addEventListener('click', goChoice);

  // защита от случайного зума двойным тапом
  document.addEventListener('dblclick', e => e.preventDefault());
}

applyAssets();
bind();
