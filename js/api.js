/* Apps Script JSON API istemcisi */
(function () {
  var ANAHTAR = 'notiself_oturum';
  // Birden çok Google hesabı açıkken kopyalanan adresteki /u/1/ parçasını temizler
  function temizUrl(u) { return String(u || '').trim().replace(/\/macros\/u\/\d+\/s\//, '/macros/s/'); }
  function apiUrl() { return temizUrl(localStorage.getItem('notiself_api') || window.NOTISELF_API || ''); }
  function token() { return localStorage.getItem(ANAHTAR) || ''; }

  var OKUMA = { portalBaslangic: 1, formGetir: 1, belgeMetni: 1, yanitGor: 1, kurumBaslangic: 1, kurumAlani: 1, belgeIndir: 1, gelirPanosu: 1, kurumRaporu: 1, yzDurum: 1, yzSonCikti: 1, feshOnizle: 1, surec: 1, oku: 1, bugun: 1, danisanKarti: 1, fiyatOnizle: 1, teknikVerisi: 1, saglikOku: 1, baslangic: 1, kodIste: 1, kodDogrula: 1, mesajHazirla: 1 };
  var bellek = {}, sonAlim = {}, sure = {}, tazeBekle = false;
  // Son dokunulan düğme: istek sürerken "bekliyor" görünür ve ikinci kez basılamaz
  var sonDugme = null, sonDugmeZaman = 0, bekleyen = 0;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button, .dugme');
    if (b) { sonDugme = b; sonDugmeZaman = Date.now(); }
  }, true);
  document.addEventListener('submit', function (e) {
    var b = e.target.querySelector('button[type=submit], button:not([type])');
    if (b) { sonDugme = b; sonDugmeZaman = Date.now(); }
  }, true);
  function ilerleme(art) {
    bekleyen = Math.max(0, bekleyen + art);
    document.documentElement.classList.toggle('ag-bekliyor', bekleyen > 0);
  }
  async function cagir(islem, veri) {
    var dugme = sonDugme && Date.now() - sonDugmeZaman < 1500 && document.contains(sonDugme) ? sonDugme : null; sonDugme = null;
    if (dugme) { dugme.classList.add('mesgul'); dugme.setAttribute('aria-busy', 'true'); if (dugme.tagName === 'BUTTON') dugme.disabled = true; }
    ilerleme(1);
    try { return await cagirAsil(islem, veri); }
    finally {
      ilerleme(-1);
      if (dugme) { dugme.classList.remove('mesgul'); dugme.removeAttribute('aria-busy'); if (dugme.tagName === 'BUTTON') dugme.disabled = false; }
    }
  }
  // Google uygulamayı uykudan uyandırır; ilk gerçek istek beklemesin
  var sonUyandirma = 0;
  function uyandir() {
    var url = apiUrl();
    if (!url || Date.now() - sonUyandirma < 240000) return;
    sonUyandirma = Date.now();
    fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'u=' + sonUyandirma, { method: 'GET' }).catch(function () {});
  }
  async function cagirAsil(islem, veri) {
    var url = apiUrl();
    if (!url) throw new Error('API adresi tanımlı değil (Ayarlar).');
    var yanit;
    try {
      yanit = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ islem: islem, token: token(), veri: veri || {} }),
        redirect: 'follow'
      });
    } catch (e) {
      throw new Error('Sunucuya ulaşılamadı. İnternet bağlantısını kontrol edin.');
    }
    var j = await yanit.json();
    if (j.oturum === false) {
      localStorage.removeItem(ANAHTAR);
      location.hash = '#/giris';
      throw new Error(j.mesaj);
    }
    if (!j.tamam) throw new Error(j.mesaj || 'İşlem tamamlanamadı.');
    if (!OKUMA[islem]) { tazeBekle = true; sonAlim = {}; } // kayıttan sonra ilk ekran taze veriyle açılır
    return j.veri !== undefined ? j.veri : j;
  }

  // ---- Hızlı okuma: önce cihazdaki son veri, arkadan tazesi ----
  function anahtar(islem, veri) { return 'nob:' + islem + ':' + JSON.stringify(veri || {}); }
  function yerel(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function tazeGetir(k, islem, veri) {
    if (sure[k]) return sure[k];
    sure[k] = cagir(islem, veri).then(function (v) {
      bellek[k] = v; sonAlim[k] = Date.now();
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kota dolu: yalnız bellekte */ }
      return v;
    }).finally(function () { delete sure[k]; });
    return sure[k];
  }
  // Önbellekte veri varsa hemen döner; arkadan gelen veri farklıysa yenilendi(v) çağrılır.
  async function hizli(islem, veri, yenilendi) {
    var k = anahtar(islem, veri);
    var eski = bellek[k] || yerel(k);
    if (!eski || tazeBekle) { tazeBekle = false; return tazeGetir(k, islem, veri); }
    if (!sonAlim[k] || Date.now() - sonAlim[k] > 5000) {
      tazeGetir(k, islem, veri).then(function (v) {
        if (yenilendi && JSON.stringify(v) !== JSON.stringify(eski)) yenilendi(v);
      }).catch(function () { /* çevrimdışı: eldeki veriyle devam */ });
    }
    return eski;
  }
  function onYukle(islem, veri) { var k = anahtar(islem, veri); if (!sonAlim[k]) tazeGetir(k, islem, veri).catch(function () {}); }
  function bellegiTemizle() { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('nob:') === 0) localStorage.removeItem(k); }); bellek = {}; sonAlim = {}; }

  window.Api = {
    cagir: cagir,
    hizli: hizli,
    onYukle: onYukle,
    bellegiTemizle: bellegiTemizle,
    temizUrl: temizUrl,
    uyandir: uyandir,
    apiUrl: apiUrl,
    token: token,
    tokenKaydet: function (t) { localStorage.setItem(ANAHTAR, t); },
    cikis: function () { localStorage.removeItem(ANAHTAR); bellegiTemizle(); }
  };
})();
