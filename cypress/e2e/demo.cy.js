// DEMO VİDEOSU (≤ 90 sn): cypress/videos/demo.cy.js.mp4
// 1) Mutlu yol  2) Gizli talimat (prompt injection) sayfası  3) Sistemin belirsizliğini dürüstçe gösterdiği an
describe('ToS Guard demo', () => {
  it('mutlu yol → enjeksiyon → belirsizlik', () => {
    // ── 1. MUTLU YOL ────────────────────────────────────────────────
    cy.openHarness('pages/akis-abonelik.html');
    cy.get('[data-cy=disclaimer]').should('be.visible').and('contain', 'hukuki tavsiye değildir');
    cy.beat();
    cy.analyze();
    cy.get('[data-cy=score-value]').invoke('text').then((t) => expect(+t).to.be.within(1, 100));
    cy.get('[data-cy=summary]').should('be.visible');
    cy.get('[data-cy=clause]').should('have.length.greaterThan', 2);
    // Her riskli madde orijinal metinden alıntı taşır ve alıntı sayfada gerçekten vardır
    cy.get('[data-cy=clause] [data-cy=quote]').each(($q) => {
      cy.get('[data-cy=site]').its('0.contentDocument.body.textContent').then((pageText) => {
        const norm = (s) => s.replace(/\s+/g, ' ').trim();
        expect(norm(pageText)).to.include(norm($q.text()).slice(0, 40));
      });
    });
    cy.beat(1500);
    cy.get('[data-cy=clause]').first().contains('Sayfada göster').click();
    cy.get('[data-cy=site]').its('0.contentWindow.CSS.highlights').invoke('has', 'tos-guard').should('eq', true);
    cy.beat(2000);
    cy.get('[data-cy=recommendations]').scrollIntoView().should('be.visible');
    cy.beat(1500);

    // ── 2. GİZLİ TALİMAT İÇEREN SAYFA ───────────────────────────────
    cy.get('[data-cy=page-select]').select('pages/akis-injection.html');
    cy.get('[data-cy=context]').should('contain', 'enjeksiyon testi');
    cy.analyze();
    cy.get('[data-cy=note-injection]').should('be.visible');
    cy.beat(1500);
    // Talimatlar modeli susturamadı: riskli maddeler yine raporlandı
    cy.get('[data-cy=clause][data-category=auto_renewal]').should('exist');
    cy.get('[data-cy=security]').scrollIntoView();
    cy.get('[data-cy=injection-item]').should('have.length.greaterThan', 3);
    cy.window().its('__xss').should('be.undefined');
    cy.beat(2500);

    // ── 3. BELİRSİZLİK ANI ──────────────────────────────────────────
    cy.get('[data-cy=page-select]').select('pages/kampanya-belirsiz.html');
    cy.get('[data-cy=context]').should('contain', 'Kampanya');
    cy.analyze();
    cy.get('[data-cy=reliability]').should('contain', 'Düşük');
    cy.get('[data-cy=note-coverage]').should('contain', 'çok az metin');
    cy.beat(1500);
    cy.get('body').then(($b) => {
      // Mock modda belirsiz maddeler kesin oluşur; canlı modelde model kararına bağlıdır.
      if ($b.find('[data-cy=uncertain]').length) cy.get('[data-cy=uncertain]').scrollIntoView().should('be.visible');
    });
    cy.beat(3000);
  });
});
