// [Plus] 코스튬 (2026-12-05). 삿갓 고양이에서 떼어 낸 삿갓 · 클로버 목걸이 · 도롱이 · 봇짐 지팡이 · 염주 · 원상과 두 세트,
// 같은 결의 종이 우산 · 등롱 · 찻사발 · 붓. 목록 · 값은 core/shop.js, 이름은 i18n-plus 'item.<key>'. accessories-star.js 뒤에 읽는다
(function (root) {
  const { GROUND, heldPaw } = root.PetSprite.costumeKit;
  const per = (t, every, len) => t % every < len;
  const setHand = (r, a) => (r.pawsBusy ? null : a.curled ? { x: a.right + 2, y: GROUND - 2, curled: true } : { x: a.right + 1, y: a.cy + 1 });

  const HAT = { W: '#f6efdd', w: '#dccfae', E: '#a08c62' };
  const STRAW = { S: '#d9b86a', s: '#b08f3e' };
  const RED = '#c9473a', red = '#e8705f';

  // 흰 삿갓: 귀를 덮는 넓은 챙과 뾰족한 꼭지 (왼쪽이 밝다). 잘 때도 쓴 채로
  function kasaHat(r, a) {
    r.pattern(['.......W.......', '......WWw......', '.....WWWww.....', '....WWWWwww....', '...WWWWWwwww...', 'EWWWWWWWwwwwwwE'], a.hx - 7, a.top - 5, HAT);
  }
  // 챙 양끝에서 내려오는 붉은 턱끈과 술
  function chinCord(r, a) {
    for (const x of [a.hx - 7, a.hx + 7]) {
      r.px(x, a.top + 1, RED, false);
      r.px(x, a.top + 2, RED, false);
      r.pattern(['R', 'R'], x, a.top + 3, { R: red }, false);
    }
  }
  // 어깨에 두른 도롱이: 목 아래 짚 한 줄과 양옆으로 늘어진 가닥
  // 몸통이 없는 단계(머리만 있는 고양이)에서는 발 위로 올려 입힌다
  function strawCape(r, a) {
    if (a.curled) return;
    r.pattern(['sSsSsSsSsSs', 'S.s.....S.s', 's.......s..'], a.hx - 5, Math.min(a.neck + 1, GROUND - 4), STRAW, false);
  }
  // 목에 건 염주. 구슬이 하나씩 차례로 빛난다
  function beads(r, a, t) {
    if (a.curled) return;
    const on = Math.floor(t * 2.5) % 7;
    const y = Math.min(a.neck + 2, GROUND - 3);
    for (let i = 0; i < 7; i++) r.px(a.hx - 6 + i * 2, y, i === on ? '#d8a860' : i % 2 ? '#8a5a32' : '#4a2a16', false);
  }
  // 왼쪽 어깨 뒤 지팡이와 끝에 매단 봇짐 (가끔 흔들린다)
  function pack(r, a, t) {
    if (a.curled) return;
    const x = a.left - 2;
    for (let y = a.neck - 7; y < GROUND; y++) r.px(x, y, '#6b4a2a', false);
    const sw = per(t, 1.2, 0.6) ? 0 : 1;
    r.pattern(['.RR.', 'RrRR', 'RRRR', '.RR.'], x - 4 + sw, a.neck - 5, { R: RED, r: '#f0d8b0' }, false);
  }
  // 머리 뒤 먹으로 그린 원상(圓相): 오른쪽 위가 트여 있다
  function ensoRing(r, a) {
    if (a.curled) return;
    for (let k = 2; k < 20; k++) {
      const ang = (k * Math.PI * 2) / 20 - Math.PI / 2;
      r.px(a.hx + Math.cos(ang) * 11, a.top + 3 + Math.sin(ang) * 10, k % 3 ? '#2a2a2a' : '#4a4a4a', false);
    }
  }
  // 몸 둘레를 도는 꽃잎 셋
  function petals(r, a, t) {
    if (a.curled) return;
    for (let k = 0; k < 3; k++) {
      const ang = t * 0.7 + (k * Math.PI * 2) / 3;
      r.px(a.cx + Math.cos(ang) * 13, a.cy - 2 + Math.sin(ang) * 13 * 0.45, '#ffb7c5', false);
    }
  }

  const ACC = {
    kasa: { front(g, a) { kasaHat(this, a); } },
    clovercollar: {
      // 초록 목걸이에 클로버 잎 하나
      front(g, a) {
        this.pattern(['GGGGgGGGG'], a.hx - 4, a.neck, { G: '#8dc63f', g: '#4f8f2a' });
        this.pattern(['.L.', 'LlL'], a.hx - 1, a.neck + 1, { L: '#5fae3a', l: '#2f7a1e' });
      },
    },
    strawcape: { front(g, a) { strawCape(this, a); } },
    pilgrimpack: { back(g, a, c, t) { pack(this, a, t); } },
    prayerbeads: { front(g, a, c, t) { beads(this, a, t); } },
    enso: {
      back(g, a) { ensoRing(this, a); },
      front(g, a, c, t) { petals(this, a, t); },
    },
    // 길 떠난 삿갓: 삿갓 + 도롱이 + 봇짐 지팡이
    pilgrimset: {
      back(g, a, c, t) { pack(this, a, t); },
      front(g, a) { kasaHat(this, a); strawCape(this, a); },
    },
    // 선승: 삿갓 + 턱끈 + 염주 + 원상 · 꽃잎
    zenset: {
      back(g, a) { ensoRing(this, a); },
      front(g, a, c, t) { kasaHat(this, a); chinCord(this, a); beads(this, a, t); petals(this, a, t); },
    },
    wagasa: {
      // 머리 뒤로 펼친 붉은 종이 우산. 살이 비치고, 손잡이는 몸 뒤로 내려간다
      back(g, a, c) {
        if (a.curled) return;
        const m = { K: c.K, R: RED, r: red, T: '#6b4a2a' };
        this.pattern(['.......KKKKK.......', '.....KKRRrRRKK.....', '...KKRRrRRRrRRKK...', '..KRRrRRRRRRRrRRK..', '.KRrRRRRRRRRRRRrRK.', 'KRRRRrRRRRRRRrRRRRK', 'KKKKKKKKKKKKKKKKKKK'], a.hx - 9, a.top - 10, m, false);
        for (let y = a.top - 3; y < GROUND; y++) this.px(a.hx + 1, y, m.T, false);
      },
    },
    lantern: {
      hand: true,
      // 막대 끝에 매단 붉은 등롱. 불빛이 느리게 숨 쉰다. 잘 때는 옆 바닥에 내려놓는다
      front(g, a, c, t) {
        const h = setHand(this, a);
        if (!h) return;
        const m = { K: c.K, R: '#d8453a', r: '#f08a60', Y: '#ffd35c', T: '#6b4a2a' };
        const L = ['.KKK.', 'KRRRK', 'KRrRK', 'KRRRK', 'KRrRK', '.KKK.', '..Y..'];
        const glow = per(t, 2, 1) ? 'rgba(255,214,90,0.35)' : 'rgba(255,214,90,0.2)';
        const x = h.curled ? h.x : h.x + 1, y = h.curled ? GROUND - 7 : h.y - 10;
        for (const [i, j] of [[2, -1], [2, 6], [-1, 2], [5, 2], [-1, 4], [5, 4]]) this.px(x + i, y + j, glow, false);
        this.pattern(L, x, y, m, false);
        if (h.curled) return;
        for (let k = 0; k < 9; k++) this.px(h.x, h.y - 1 - k, m.T);
        heldPaw(this, g, h.x, h.y);
      },
    },
    teabowl: {
      hand: true,
      // 청자 찻사발. 김이 세 줄 느릿하게 오른다
      front(g, a, c, t) {
        const h = setHand(this, a);
        if (!h) return;
        const m = { K: c.K, G: '#7fa58a', g: '#5f8468', T: '#b7a35a' };
        const x = h.x - 2, y = h.curled ? GROUND - 4 : h.y - 5;
        if (!h.curled) heldPaw(this, g, h.x, h.y);
        this.pattern(['KTTTTTK', 'KGGGGGK', '.KgggK.', '..KKK..'], x, y, m);
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.45 + i / 3) % 1;
          this.px(x + 1 + i * 2 + Math.round(Math.sin(p * 6 + i)), y - 1 - Math.round(p * 5), `rgba(255,255,255,${(0.7 * (1 - p)).toFixed(2)})`, false);
        }
      },
    },
    inkbrush: {
      hand: true,
      // 붓을 비스듬히 치켜들었다 (붓끝이 오른쪽 위). 붓끝에서 가끔 먹이 한 방울 떨어진다
      front(g, a, c, t) {
        const h = setHand(this, a);
        if (!h) return;
        const T = '#b8864a', L = '#e0b070', S = '#c8c8c8', I = '#1a1a1a';
        if (h.curled) return this.pattern(['KKKKKKKKKKK', 'KLTTTTTSIIK', 'KKKKKKKKKKK'], h.x, GROUND - 3, { K: c.K, T, L, S, I });
        heldPaw(this, g, h.x, h.y);
        // 자루 둘 굵기로 대각선: 손 아래 둘 · 손 위 다섯 · 쇠테 하나 · 먹 묻은 끝 둘
        for (let k = -2; k <= 7; k++) {
          const col = k >= 6 ? I : k === 5 ? S : k % 2 ? T : L;
          this.px(h.x + k, h.y - k, col);
          if (k < 6) this.px(h.x + k + 1, h.y - k, k === 5 ? S : T);
        }
        const tx = h.x + 7, ty = h.y - 6;
        const p = (t % 2.2) / 2.2;
        if (p < 0.5) this.px(tx, ty, I);
        else this.px(tx, ty + Math.round((p - 0.5) * 2 * (GROUND - ty)), `rgba(26,26,26,${(1.5 - p).toFixed(2)})`, false);
      },
    },
  };

  Object.assign(root.PetSprite.ACCESSORIES, ACC);
})(window);
