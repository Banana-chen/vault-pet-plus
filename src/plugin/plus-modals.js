'use strict';
// [Plus] 링크 정리 창 (옵시디언 모달). 카드 잇기는 plugin/connect-view.js (사이드바 판). 노트 글은 setText 로만 넣는다 (HTML 로 그리지 않는다)
const { Modal, Setting, Notice } = require('obsidian');

// 카드 한 장: 제목과 첫 단락 (가리지 않는다). 글은 setText 로만 넣는다
function drawCard(parent, c) {
  const box = parent.createDiv({ cls: 'vpp-question' });
  box.createDiv({ cls: 'vpp-title', text: c.title });
  if (c.question) box.appendText(c.question);
  return box;
}

class TidyModal extends Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
    this.plus = plugin.plus;
  }

  t(k, v) {
    return this.plugin.host.T.t(k, v);
  }

  onOpen() {
    this.modalEl.addClass('vpp');
    this.titleEl.setText(this.t('plus.tidyTitle'));
    this.render();
  }

  onClose() {
    this.contentEl.empty();
  }

  async render() {
    const list = await this.plus.mentions();
    const el = this.contentEl;
    el.empty();
    if (!list.length) {
      el.createEl('p', { text: this.t('plus.tidyEmpty') });
      return;
    }
    el.createEl('p', { cls: 'setting-item-description', text: this.t('plus.tidyIntro') });
    for (const m of list) {
      const box = el.createDiv({ cls: 'vpp-tidy' });
      box.createEl('b', { text: m.path.replace(/\.md$/, '') });
      box.createDiv({ cls: 'vpp-diff vpp-before', text: m.before });
      box.createDiv({ cls: 'vpp-diff vpp-after', text: m.after });
      new Setting(box).addButton((b) =>
        b
          .setButtonText(this.t('plus.tidyApply'))
          .setCta()
          .onClick(async () => {
            b.setDisabled(true);
            if (!(await this.plus.applyTidy(m))) new Notice(this.t('plus.tidyChanged'));
            this.render();
          }),
      );
    }
  }
}

module.exports = { TidyModal, drawCard };
