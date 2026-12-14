/* Apps Script JSON API istemcisi */
(function () {
  var ANAHTAR = 'notiself_oturum';
  function apiUrl() { return localStorage.getItem('notiself_api') || window.NOTISELF_API || ''; }
  function token() { return localStorage.getItem(ANAHTAR) || ''; }

  async function cagir(islem, veri) {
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
    return j.veri !== undefined ? j.veri : j;
  }

  window.Api = {
    cagir: cagir,
    apiUrl: apiUrl,
    token: token,
    tokenKaydet: function (t) { localStorage.setItem(ANAHTAR, t); },
    cikis: function () { localStorage.removeItem(ANAHTAR); }
  };
})();
