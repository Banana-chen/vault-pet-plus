'use strict';
// [Plus] 카드 잇기 판 (오른쪽 사이드바, 옵시디언 ItemView). 편집기를 가리지 않는다:
//  - 옛 카드 · 후보의 제목을 누르면 편집기에서 열리고 (Ctrl 로 새 탭), 올리면 옵시디언의 페이지 미리보기가 뜬다
//  - 추천이 마땅치 않으면 제목으로 찾아서 잇는다
//  - 후보를 고르고 이유 한 줄을 적어야 잇는다 (이유가 알맹이). 넘기기는 본 것으로 치지 않고, 카드 아님은 다시 내지 않는다
// 노트 글은 setText 로만 넣는다 (HTML 로 그리지 않는다). 노트를 고치는 건 plus.connect · plus.writeCard 뿐이고, 버튼을 눌렀을 때만
const { ItemView, Setting, Notice } = require('obsidian');
const { ModalCat } = require('./plus-cat');

const VIEW_TYPE = 'vault-pet-plus-connect';
const SEARCH_MS = 150;

class ConnectView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.plus = plugin.plus;
    this.cards = [];
    this.cat = null;
  }

  getViewType() {
    return VIEW_TYPE;
  }

  getDisplayText() {
    return this.t('plus.cmdReview');
  }

  getIcon() {
    return 'link';
  }

  t(k, v) {
    return this.plugin.host.T.t(k, v);
  }

  async onOpen() {
    this.contentEl.addClass('vpp', 'vpp-view');
    this.contentEl.toggleClass('vpp-still', !!this.plugin.settings.get('lowPower'));
    await this.load();
  }

  onClose() {
    this.wrap();
    if (this.cat) this.cat.destroy();
    this.contentEl.empty();
  }

  // 오늘 볼 카드를 새로 받아 처음부터
  async load() {
    this.wrap();
    this.cards = await this.plus.dueCards();
    this.i = 0;
    this.links = 0;
    this.xp = 0;
    this.reasons = []; // 이번에 적은 이유 { from, to, reason } (끝에 모아 보여 준다)
    this.render();
  }

  // 이어 놓고 '다음'을 안 누른 채 닫거나 다시 시작해도 그 카드는 본 것으로 (다음 상자로). 본 수만큼 말풍선
  wrap() {
    if (!this.cards.length) return;
    if (this.linkedHere > 0 && this.i < this.cards.length) this.done(this.cards[this.i]);
    this.plus.finish(this.links, this.i);
    this.cards = [];
  }

  // 카드 한 장을 다 봤다: 다음 상자로
  done(c) {
    this.plus.visit(c.key);
    this.linkedHere = 0;
    this.i++;
  }

  // 제목 = 노트로 가는 링크. 누르면 편집기에서 (Ctrl 새 탭), 올리면 페이지 미리보기
  link(parent, path, title) {
    const a = parent.createEl('a', { cls: 'internal-link vpp-link', text: title, href: '#' });
    a.addEventListener('click', (e) => {
      e.preventDefault();
      this.app.workspace.openLinkText(path, '', e.ctrlKey || e.metaKey);
    });
    a.addEventListener('mouseover', (e) => {
      this.app.workspace.trigger('hover-link', { event: e, source: VIEW_TYPE, hoverParent: this, targetEl: a, linktext: path, sourcePath: '' });
    });
    return a;
  }

  render() {
    const el = this.contentEl;
    el.empty();
    if (this.cat) this.cat.destroy();
    this.cat = null;
    if (!this.cards.length) {
      el.createEl('p', { text: this.t('plus.reviewEmpty') });
      new Setting(el).addButton((b) => b.setButtonText(this.t('plus.again')).onClick(() => this.load()));
      return;
    }
    if (this.i >= this.cards.length) {
      el.createEl('p', { cls: 'vpp-result', text: this.t('plus.summary', { total: this.cards.length, links: this.links, xp: this.xp }) });
      if (this.reasons.length) {
        el.createEl('p', { cls: 'setting-item-description', text: this.t('plus.reasonsTitle') });
        const list = el.createEl('ul', { cls: 'vpp-reasons' });
        for (const x of this.reasons) list.createEl('li', { text: `${x.from} → ${x.to}：${x.reason}` });
      }
      new Setting(el).addButton((b) => b.setButtonText(this.t('plus.close')).setCta().onClick(() => this.leaf.detach()));
      return;
    }
    const c = this.cards[this.i];
    this.linkedHere = 0;
    this.countedHere = false; // 이 카드를 '이은 카드'로 셌는지 (카드당 한 번)
    this.picked = null;
    this.shown = c.candidates.map((x) => x.path);
    el.createEl('h4', { text: this.t('plus.reviewTitle', { i: this.i + 1, total: this.cards.length }) });
    const stage = el.createDiv({ cls: 'vpp-stage' });
    this.cat = new ModalCat(this.plugin, stage);
    stage.createEl('p', { cls: 'setting-item-description', text: this.t('plus.reviewFrom', { name: this.plugin.settings.get('petName') }) });
    const card = el.createDiv({ cls: 'vpp-question' });
    this.link(card.createDiv({ cls: 'vpp-title' }), c.path, c.title);
    if (c.question) card.appendText(c.question);
    el.createEl('p', { cls: 'vpp-why', text: this.t('plus.linked', { n: c.linked }) });

    // 찾기: 추천에 없는 카드도 제목으로
    const search = el.createEl('input', { type: 'search', cls: 'vpp-input', attr: { placeholder: this.t('plus.search') } });
    this.listEl = el.createDiv();
    this.drawCandidates(c, c.candidates);
    let timer = 0;
    search.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const q = search.value.trim();
        this.drawCandidates(c, q ? c.find(q, this.linkedPaths(c)) : c.candidates, !!q);
      }, SEARCH_MS);
    });

    // 이유 (후보를 고른 뒤). 판 바닥에 붙어 있어서 후보를 훑는 동안에도 보인다
    const foot = el.createDiv({ cls: 'vpp-foot' });
    this.pickEl = foot.createDiv({ cls: 'vpp-why', text: this.t('plus.pick') });
    this.reasonEl = foot.createEl('input', { type: 'text', cls: 'vpp-input', attr: { placeholder: this.t('plus.reason') } });
    // 중국어 입력기로 글자를 고르는 중(조합 중)에 누른 Enter 는 확인이 아니다
    this.reasonEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      this.go(c);
    });
    new Setting(foot)
      .addButton((b) => b.setButtonText(this.t('plus.connect')).setCta().onClick(() => this.go(c)))
      .addButton((b) =>
        b.setButtonText(this.t('plus.reshuffle')).onClick(() => {
          const more = c.more(this.shown);
          this.shown.push(...more.map((x) => x.path));
          search.value = '';
          this.drawCandidates(c, more);
        }),
      );
    new Setting(foot)
      .addButton((b) =>
        b
          .setButtonText(this.t('plus.skip'))
          .setTooltip(this.t('plus.skipDesc'))
          .onClick(() => {
            this.plus.skip(c.key);
            this.i++;
            this.render();
          }),
      )
      .addButton((b) =>
        b
          .setButtonText(this.t('plus.notCard'))
          .setTooltip(this.t('plus.notCardDesc'))
          .onClick(() => {
            this.plus.mute(c.key);
            this.i++;
            this.render();
          }),
      )
      .addButton((b) =>
        b.setButtonText(this.t('plus.next')).onClick(() => {
          this.done(c);
          this.render();
        }),
      );
  }

  // 이 카드에서 이번에 이은 카드들 (찾기 · 다시 뽑기에서 뺀다)
  linkedPaths(c) {
    return this.reasons.filter((x) => x.fromPath === c.path).map((x) => x.toPath);
  }

  drawCandidates(c, list, searching = false) {
    const el = this.listEl;
    el.empty();
    this.picked = null;
    this.pickEl && this.pickEl.setText(this.t('plus.pick'));
    const linked = new Set(this.linkedPaths(c));
    if (!list.length) el.createEl('p', { cls: 'vpp-why', text: this.t(searching ? 'plus.noMatch' : 'plus.noCands') });
    for (const o of list) {
      const box = el.createDiv({ cls: 'vpp-cand' });
      this.link(box.createEl('b'), o.path, o.title);
      box.createDiv({ cls: 'vpp-why', text: this.t('plus.why.' + o.why, { via: o.via }) });
      if (o.excerpt) box.createDiv({ cls: 'vpp-excerpt', text: o.excerpt });
      if (linked.has(o.path)) {
        box.addClass('vpp-done');
        box.createEl('p', { cls: 'vpp-result vpp-right', text: this.t('plus.connectedNoXp') });
        continue;
      }
      box.addEventListener('click', () => this.pick(o, box));
    }
  }

  pick(o, box) {
    this.picked = o;
    for (const x of this.listEl.querySelectorAll('.vpp-pick')) x.removeClass('vpp-pick');
    box.addClass('vpp-pick');
    this.pickEl.setText(this.t('plus.picked', { title: o.title }));
    this.reasonEl.focus();
  }

  // 잇기: 고른 후보가 없거나 이유가 비면 그 자리를 짚어 준다
  async go(c) {
    const o = this.picked;
    const box = this.listEl.querySelector('.vpp-pick');
    if (!o || !box) {
      this.pickEl.addClass('vpp-need');
      window.setTimeout(() => this.pickEl.removeClass('vpp-need'), 800);
      return;
    }
    const reason = this.reasonEl.value.trim();
    if (!reason) {
      this.reasonEl.addClass('vpp-need');
      this.reasonEl.focus();
      return;
    }
    this.reasonEl.removeClass('vpp-need');
    this.reasonEl.disabled = true;
    const countCard = !this.countedHere;
    this.countedHere = true;
    const res = await this.plus.connect(c.path, o.path, reason, countCard);
    this.reasonEl.disabled = false;
    if (res === null) {
      if (countCard) this.countedHere = false;
      new Notice(this.t('plus.connectFail'));
      return;
    }
    this.links++;
    this.linkedHere++;
    this.xp += res.xp;
    this.reasons.push({ from: c.title, to: o.title, reason, fromPath: c.path, toPath: o.path });
    this.reasonEl.value = '';
    this.picked = null;
    this.pickEl.setText(this.t('plus.pick'));
    if (this.cat) this.cat.act('right');
    box.removeClass('vpp-pick');
    box.addClass('vpp-done');
    this.showResult(c, o, box, reason, res);
  }

  // 이은 뒤: 노트에 쓴 줄 · 상대에도 썼는지 · 이제 몇 장과 이어졌는지 · 다음 단계까지 · 이유를 새 카드로
  showResult(c, o, box, reason, res) {
    box.createEl('p', { cls: 'vpp-result vpp-right', text: res.xp ? this.t('plus.connected', { xp: res.xp }) : this.t('plus.connectedNoXp') });
    box.createDiv({ cls: 'vpp-line', text: res.line });
    const notes = [this.t('plus.linkedNow', { n: c.linked + this.linkedHere })];
    if (res.back) notes.push(this.t('plus.alsoBack'));
    if (res.connectionsLeft !== null) {
      notes.push(res.connectionsLeft > 0 ? this.t('plus.left', { n: res.connectionsLeft, stage: res.nextStage }) : this.t('plus.ready', { stage: res.nextStage }));
    }
    box.createDiv({ cls: 'vpp-why', text: notes.join(' · ') });
    const row = new Setting(box).addButton((b) =>
      b.setButtonText(this.t('plus.newCard')).onClick(async (e) => {
        e.stopPropagation();
        b.setDisabled(true);
        const f = await this.plus.writeCard(c.path, o.path, reason);
        row.settingEl.remove();
        if (!f) {
          box.createEl('p', { cls: 'vpp-result vpp-wrong', text: this.t('plus.cardFail') });
          return;
        }
        const made = box.createEl('p', { cls: 'vpp-result vpp-right' });
        this.link(made, f.path, this.t('plus.cardMade', { title: f.basename }));
      }),
    );
  }
}

module.exports = { ConnectView, VIEW_TYPE: VIEW_TYPE };
