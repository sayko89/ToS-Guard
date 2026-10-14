// Rapor arayüzü. Uzantının yan panelinde ve demo/Cypress harness'ında aynı kod çalışır;
// fark yalnızca "bridge" nesnesindedir.
//
// GÜVENLİK: sayfadan gelen hiçbir metin innerHTML ile basılmaz (yalnızca textContent).
// Böylece analiz edilen sayfa, rapor ekranına HTML/JS sokamaz.

import { DISCLAIMER } from '../../core/analyze.js';

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}

const clean = (...xs) => xs.filter((x) => x != null && x !== false);
const pct = (x) => `%${Math.round(x * 100)}`;
const VERIF = {
  exact: ['✓ Alıntı doğrulandı', 'ok'],
  elided: ['✓ Kısaltılmış alıntı doğrulandı', 'ok'],
  fuzzy: ['≈ Yaklaşık eşleşme', 'warn'],
};

/**
 * @param {HTMLElement} root
 * @param {{
 *   getContext: () => Promise<{title,url,detected,report,hasKey,model}>,
 *   analyze: (onProgress) => Promise<object>,
 *   highlight: (quote) => Promise<{found:boolean}>,
 *   openOptions: () => void,
 *   onContextChange?: (cb) => void,
 * }} bridge
 */
export function mountPanel(root, bridge) {
  root.replaceChildren();
  const disclaimer = h('div', { class: 'disclaimer', role: 'note', 'data-cy': 'disclaimer' }, h('strong', { text: '⚖ Uyarı: ' }), DISCLAIMER);
  const head = h('header', { class: 'top' }, h('div', { class: 'brand' }, h('span', { class: 'logo', text: '§' }), h('span', { text: 'ToS Guard' })), h('button', { class: 'link', text: 'Ayarlar', onclick: () => bridge.openOptions() }));
  const ctxBox = h('section', { class: 'ctx', 'data-cy': 'context' });
  const out = h('main', { class: 'out', 'data-cy': 'report' });
  root.append(head, disclaimer, ctxBox, out);

  let busy = false;

  async function refresh() {
    const ctx = await bridge.getContext();
    renderContext(ctx);
    if (ctx.report) renderReport(ctx.report);
    else out.replaceChildren();
    if (ctx.autoAnalyze && ctx.detected && ctx.hasKey && !ctx.report) run();
  }

  function renderContext(ctx) {
    const btn = h('button', { class: 'primary', 'data-cy': 'analyze', text: busy ? 'Analiz ediliyor…' : 'Koşulları analiz et', disabled: busy || !ctx.hasKey, onclick: run });
    ctxBox.replaceChildren(...clean(
      h('div', { class: 'page-title', text: ctx.title || '(başlıksız sayfa)' }),
      h('div', { class: 'muted small', text: ctx.detected ? '● Bu sayfa bir sözleşme / politika metni gibi görünüyor.' : '○ Sayfa türü otomatik tanınmadı; yine de analiz edebilirsiniz.' }),
      !ctx.hasKey ? h('div', { class: 'callout warn', 'data-cy': 'no-key' }, 'Kendi LLM API anahtarınızı girmeniz gerekiyor. ', h('button', { class: 'link', text: 'Ayarları aç', onclick: () => bridge.openOptions() })) : null,
      h('div', { class: 'row' }, btn, ctx.model ? h('span', { class: 'muted small', text: `Model: ${ctx.model}` }) : null),
    ));
  }

  async function run() {
    if (busy) return;
    busy = true;
    const bar = h('div', { class: 'progress', 'data-cy': 'progress' }, h('div', { class: 'bar' }));
    const label = h('div', { class: 'muted small', text: 'Sayfa metni okunuyor (page-agent)…' });
    out.replaceChildren(h('div', { class: 'card' }, label, bar));
    ctxBox.querySelector('[data-cy=analyze]')?.setAttribute('disabled', '');
    try {
      const report = await bridge.analyze((p) => {
        if (p.stage === 'extract') label.textContent = 'Sayfa metni okunuyor (page-agent)…';
        if (p.stage === 'llm') {
          label.textContent = `Model analiz ediyor… ${p.done ?? 0}/${p.total ?? '?'} parça`;
          if (p.total) bar.firstChild.style.width = `${Math.max(8, (100 * (p.done || 0)) / p.total)}%`;
        }
      });
      renderReport(report);
    } catch (e) {
      const msg = String(e?.message || e);
      out.replaceChildren(
        h('div', { class: 'callout danger', 'data-cy': 'error' }, msg === 'NO_KEY' ? 'API anahtarı ayarlanmamış.' : `Analiz başarısız: ${msg}`),
      );
    } finally {
      busy = false;
      ctxBox.querySelector('[data-cy=analyze]')?.removeAttribute('disabled');
    }
  }

  function quoteBlock(q) {
    const status = h('span', { class: 'small muted' });
    return h(
      'div',
      { class: 'quote-wrap' },
      h('blockquote', { class: 'quote', 'data-cy': 'quote', text: q }),
      h('button', {
        class: 'link small',
        text: 'Sayfada göster ↗',
        onclick: async () => {
          const r = await bridge.highlight(q).catch(() => ({ found: false }));
          status.textContent = r.found ? '' : ' Sayfada konumlanamadı.';
        },
      }),
      status,
    );
  }

  function clauseCard(c, uncertain = false) {
    const [vText, vCls] = VERIF[c.verification] || ['?', 'warn'];
    return h(
      'article',
      { class: `clause sev-${c.severity}${uncertain ? ' uncertain' : ''}`, 'data-cy': uncertain ? 'uncertain-clause' : 'clause', 'data-category': c.category },
      h('div', { class: 'chips' }, h('span', { class: 'chip cat', text: c.categoryLabel }), h('span', { class: `chip sev ${c.severity}`, text: `${c.severityLabel} şiddet` }), h('span', { class: `chip ${vCls}`, text: vText }), h('span', { class: 'chip', text: `Model güveni ${pct(c.confidence)}` })),
      quoteBlock(c.quote),
      h('p', { class: 'explain', text: c.explanation_tr }),
      uncertain && c.uncertainReasons?.length ? h('ul', { class: 'reasons' }, c.uncertainReasons.map((r) => h('li', { text: r }))) : null,
    );
  }

  function section(title, cy, ...kids) {
    return h('section', { class: 'sec', 'data-cy': cy }, h('h3', { text: title }), ...kids);
  }

  function renderReport(r) {
    const gauge = h(
      'div',
      { class: `score band-${r.band.key}`, 'data-cy': 'score' },
      h('div', { class: 'num', 'data-cy': 'score-value', text: String(r.score) }),
      h('div', {}, h('div', { class: 'band', text: r.band.label }), h('div', { class: 'small', 'data-cy': 'reliability', text: `Skor güvenilirliği: ${r.reliability.label}` }), r.reliability.reasons.length ? h('div', { class: 'small muted', text: r.reliability.reasons.join(' · ') }) : null),
    );

    const notes = r.notes.length
      ? h('div', { class: 'notes', 'data-cy': 'notes' }, r.notes.map((n) => h('div', { class: `callout ${n.level}`, 'data-cy': `note-${n.kind}`, text: n.text })))
      : null;

    const clauses = r.clauses.length
      ? r.clauses.map((c) => clauseCard(c))
      : [h('p', { class: 'muted', text: 'Alıntıyla doğrulanabilen riskli madde bulunamadı.' })];

    const uncertain = r.uncertain.length || r.crossCheck.length
      ? section(
          `Belirsiz — kendiniz kontrol edin (${r.uncertain.length + r.crossCheck.length})`,
          'uncertain',
          h('p', { class: 'small muted', text: 'Sistem bu maddelerden emin değil. Skora ya hiç katılmadılar ya da yarım ağırlıkla katıldılar.' }),
          r.uncertain.map((c) => clauseCard(c, true)),
          r.crossCheck.map((x) =>
            h('article', { class: 'clause uncertain', 'data-cy': 'crosscheck' }, h('div', { class: 'chips' }, h('span', { class: 'chip cat', text: x.categoryLabel }), h('span', { class: 'chip warn', text: 'Anahtar kelime sinyali — model raporlamadı' })), x.samples.map((s) => quoteBlock(s.quote))),
          ),
        )
      : null;

    const recs = r.recommendations.length
      ? section('Öneriler', 'recommendations', h('ul', { class: 'recs' }, r.recommendations.map((x) => h('li', {}, h('strong', { text: `${x.categoryLabel}: ` }), x.text))), h('p', { class: 'small muted', text: 'Öneriler genel bilgilendirmedir; hukuki tavsiye değildir.' }))
      : null;

    const inj = r.injection;
    const hiddenOther = inj.hidden.length - inj.hiddenWithInstructions.length;
    const security = section(
      'Güvenlik denetimi',
      'security',
      h('ul', { class: 'small' }, h('li', { text: `Görünür metinde yakalanan talimat: ${inj.removedVisible.length}` }), h('li', { text: `Gizli metinde yakalanan talimat: ${inj.hiddenWithInstructions.length}` }), h('li', { text: `Analize alınmayan diğer gizli metin parçası: ${hiddenOther}` }), h('li', { text: `Alıntısı bulunamadığı için reddedilen model iddiası: ${r.rejected.length}` })),
      [...inj.removedVisible.map((x) => ({ text: x.text, where: 'görünür metin' })), ...inj.hiddenWithInstructions.map((x) => ({ text: x.text, where: x.method }))].map((x) =>
        h('div', { class: 'callout danger small', 'data-cy': 'injection-item' }, h('strong', { text: `Şüpheli talimat (${x.where}): ` }), h('span', { class: 'mono', text: x.text.slice(0, 300) })),
      ),
      r.rejected.length
        ? h('details', { 'data-cy': 'rejected' }, h('summary', { text: 'Reddedilen iddiaları göster' }), r.rejected.map((x) => h('div', { class: 'small rej' }, h('span', { class: 'chip', text: x.category || '?' }), ` ${x.reason}: `, h('span', { class: 'mono', text: (x.quote || '').slice(0, 200) }))))
        : null,
    );

    const meta = h(
      'footer',
      { class: 'meta small muted' },
      `Model: ${r.meta.model} · çıktı modu: ${r.meta.modes.join(', ') || '-'} · ${r.coverage.okChunks}/${r.coverage.chunks} parça · ${r.coverage.paragraphs} paragraf · ${(r.meta.durationMs / 1000).toFixed(1)} sn`,
      h('button', {
        class: 'link small',
        text: ' JSON indir',
        onclick: () => {
          const { paragraphs, ...rest } = r;
          const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(rest, null, 2)], { type: 'application/json' })), download: 'tos-guard-rapor.json' });
          a.click();
        },
      }),
    );

    out.replaceChildren(...clean(
      h('div', { class: 'card' }, gauge, h('p', { class: 'summary', 'data-cy': 'summary', text: r.summary_tr })),
      notes,
      section(`Riskli maddeler (${r.clauses.length})`, 'clauses', ...clauses),
      uncertain,
      recs,
      security,
      meta,
    ));
  }

  bridge.onContextChange?.(refresh);
  refresh();
  return { refresh, run };
}
