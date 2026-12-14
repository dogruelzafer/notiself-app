/* NOTISELF Koç Kokpiti ve danışan alanı — Aşama 7.2 */
(function () {
  'use strict';
  var E = document.getElementById('ekran');
  var S = { urunler: [], ayar: {}, sablonlar: [], teknik: null };
  var SURUM_ON = '0.6';

  // ---------------- yardımcılar ----------------
  function h(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sayi(v) { var n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? 0 : n; }
  function para(v) { return sayi(v).toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' TL'; }
  var AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  var GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  function tarih(s, saatli) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
    if (!m) return '';
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return GUNLER[d.getDay()] + ' ' + (+m[3]) + ' ' + AYLAR[+m[2] - 1] + (saatli && m[4] ? ' ' + m[4] + ':' + m[5] : '');
  }
  var GUN_TAM = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var AY_TAM = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function tarihNesne(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function saat(s) { var m = String(s || '').match(/T(\d{2}:\d{2})/); return m ? m[1] : ''; }
  function gunFark(a, b) { return Math.round((tarihNesne(b) - tarihNesne(a)) / 86400000); }
  // Seans patikası: her bölüm bir seans; dolu = yapıldı, altın = sıradaki, boş = kalan
  function patika(hak, kul, buyuk) {
    hak = Math.max(0, Math.round(sayi(hak))); kul = Math.min(hak, Math.max(0, Math.round(sayi(kul))));
    if (!hak) return '';
    var n = Math.min(hak, 24), parca = '';
    for (var i = 0; i < n; i++) parca += '<i class="' + (i < kul ? 'dolu' : (i === kul ? 'sira' : '')) + '"></i>';
    return '<span class="patika' + (buyuk ? ' buyuk' : '') + '" role="img" aria-label="' + hak + ' seansın ' + kul + ' tanesi yapıldı">' + parca + '</span>';
  }
  function basHarf(ad) { return String(ad || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toLocaleUpperCase('tr'); }
  function bugun() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function bildir(m) { var b = document.getElementById('bildirim'); b.textContent = m; b.classList.add('goster'); b.onclick = function () { b.classList.remove('goster'); }; clearTimeout(bildir.t); bildir.t = setTimeout(function () { b.classList.remove('goster'); }, 3200); }
  var sessizCizim = false;
  function yukleniyor(m) { if (sessizCizim) return; E.innerHTML = '<div class="yukleniyor">' + h(m || 'Yükleniyor…') + '</div>'; }
  function hata(e) { console.error(e); bildir(e.message || String(e)); }
  function el(sec) { return E.querySelector(sec); }
  function hepsi(sec) { return Array.prototype.slice.call(E.querySelectorAll(sec)); }
  function formVeri(form) { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = String(v).trim(); }); return o; }
  function sec(ad, deger, secenekler, bos) {
    return '<select name="' + ad + '">' + (bos ? '<option value="">' + h(bos) + '</option>' : '') + secenekler.map(function (s) {
      var v = Array.isArray(s) ? s[0] : s, t = Array.isArray(s) ? s[1] : s;
      return '<option value="' + h(v) + '"' + (String(v) === String(deger) ? ' selected' : '') + '>' + h(t) + '</option>';
    }).join('') + '</select>';
  }
  function durumEtiketi(d) {
    var r = { 'Aktif': 'yesil', 'Ödendi': 'yesil', 'Yapıldı': 'yesil', 'Tamamlandı': 'yesil', 'Gecikti': 'kirmizi', 'Süresi doldu': 'kirmizi', 'Bildirimsiz iptal – sayılır': 'kirmizi', 'Teklif': 'altin', 'Aday': 'altin', 'Dondurulmuş': 'altin' }[d] || '';
    return '<span class="etiket ' + r + '">' + h(d) + '</span>';
  }
  function waAc(r) {
    if (r.url) { window.open(r.url, '_blank'); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(r.metin);
    alert('Telefon numarası kayıtlı değil. Metin panoya kopyalandı:\n\n' + r.metin);
  }
  async function mesaj(veri) { try { waAc(await Api.cagir('mesajHazirla', veri)); } catch (e) { hata(e); } }

  // ---------------- yerel önbellek ----------------
  function yerelOku(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function yerelYaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kota */ } }

  async function baslangicYukle(zorla) {
    var b = yerelOku('notiself_baslangic');
    if (!b || zorla) { b = await Api.cagir('baslangic'); yerelYaz('notiself_baslangic', b); }
    S.urunler = b.urunler; S.sablonlar = b.sablonlar;
    S.ayar = {}; b.ayarlar.forEach(function (a) { S.ayar[a.anahtar] = a.deger; });
    var t = yerelOku('notiself_teknik');
    var eski = !t || (Date.now() - (t._alindi || 0)) > 86400000;
    if (!t || zorla || (eski && navigator.onLine)) {
      try { t = await Api.cagir('teknikVerisi', { yenile: !!zorla }); t._alindi = Date.now(); yerelYaz('notiself_teknik', t); }
      catch (e) { if (!t) throw e; }
    }
    S.teknik = t;
  }
  function teknikBul(kod) { return (S.teknik && S.teknik.teknikler || []).filter(function (t) { return t.kod === kod; })[0]; }
  function etiketler(grup) { return (S.teknik && S.teknik.etiketler || []).filter(function (e) { return e.grup === grup; }); }

  // ---------------- yönlendirme ----------------
  var EKRANLAR = {};
  // Ekran açıldıktan sonra kullanıcı bir şeye dokunduysa arkadan gelen veriyle ekran yeniden çizilmez.
  var kirli = false;
  ['input', 'change', 'click'].forEach(function (t) { E.addEventListener(t, function () { kirli = true; }, true); });
  function tazele() {
    var hash = location.hash;
    return function () { if (location.hash === hash && !kirli && !document.hidden) yonlendir(true); };
  }
  var OKU = {
    danisanlar: { sayfalar: ['Danisanlar', 'Kurumlar', 'Programlar', 'Seanslar'] },
    odemeler: { sayfalar: ['Odemeler', 'Programlar', 'Danisanlar', 'Kurumlar'] }
  };
  var KOC_MENU = null;
  function rol() { return localStorage.getItem('notiself_rol') || 'Koç'; }
  function portalMi() { return rol() === 'Danışan' || rol() === 'Veli'; }
  function menuKur() {
    var m = document.getElementById('menu');
    if (KOC_MENU === null) KOC_MENU = m.innerHTML;
    var hedef = portalMi() ? (window.Portal ? window.Portal.menu(rol()) : '') : KOC_MENU;
    if (m.getAttribute('data-rol') !== rol()) { m.innerHTML = hedef; m.setAttribute('data-rol', rol()); }
  }
  function yonlendir(sessiz) {
    if (sessiz !== true) sessiz = false;
    var parca = (location.hash || '#/bugun').slice(2).split('?');
    var yol = parca[0].split('/');
    var sorgu = {}; (parca[1] || '').split('&').forEach(function (p) { if (p) { var kv = p.split('='); sorgu[kv[0]] = decodeURIComponent(kv[1] || ''); } });
    var ad = yol[0] || 'bugun';
    if (!Api.token() && ad !== 'giris') { location.hash = '#/giris'; return; }
    var portalEkrani = ad === 'p' || ad.indexOf('p-') === 0;
    if (Api.token() && portalMi() && !portalEkrani && ad !== 'giris') { location.hash = '#/p'; return; }
    if (Api.token() && !portalMi() && portalEkrani) { location.hash = '#/bugun'; return; }
    menuKur();
    document.getElementById('menu').hidden = ad === 'giris';
    var detay = /^(danisan|kurum|seans|program-yeni|danisan-form|kurum-form|p-form|p-onay)$/.test(ad);
    var geri = document.getElementById('geri');
    if (geri) { geri.hidden = !detay; geri.onclick = function () { if (history.length > 1) history.back(); else location.hash = ad === 'seans' ? '#/bugun' : ad === 'p-form' ? '#/p-formlar' : ad === 'p-onay' ? '#/p-belgeler' : '#/danisanlar'; }; }
    var fab = document.getElementById('fab');
    if (fab) fab.hidden = !(ad === 'danisanlar' || ad === 'bugun');
    Array.prototype.forEach.call(document.querySelectorAll('.alt a'), function (a) {
      var r = a.getAttribute('data-r');
      a.classList.toggle('aktif', r === ad || (r === 'danisanlar' && /^(danisan|kurum|seans|program)/.test(ad)) || (r === 'p-formlar' && ad === 'p-form') || (r === 'p-belgeler' && ad === 'p-onay'));
    });
    var kaydirma = window.scrollY;
    kirli = false;
    sessizCizim = sessiz;
    if (!sessiz) window.scrollTo(0, 0);
    var f = EKRANLAR[ad] || EKRANLAR.bugun;
    Promise.resolve(f(yol[1], sorgu)).then(function () { if (sessiz) window.scrollTo(0, kaydirma); }).catch(hata).then(function () { sessizCizim = false; kirli = false; });
  }
  window.addEventListener('hashchange', function () { yonlendir(false); });
  function baglanti() { document.getElementById('baglanti').classList.toggle('yok', !navigator.onLine); }
  window.addEventListener('online', baglanti); window.addEventListener('offline', baglanti);

  // ---------------- Giriş ----------------
  EKRANLAR.giris = function () {
    var url = Api.apiUrl();
    E.innerHTML = '<div class="giris kart altin"><h1>Giriş</h1><p class="kucuk">E-posta adresini yaz; 6 haneli giriş kodu e-postana gelir. Şifre yok.</p>' +
      (url ? '' : '<label>Uygulama adresi (Apps Script /exec)</label><input id="g-url" placeholder="https://script.google.com/macros/s/…/exec">') +
      '<form id="g1"><label>E-posta</label><input name="eposta" type="email" autocomplete="email" required value="' + h(localStorage.getItem('notiself_eposta') || '') + '">' +
      '<div class="dugmeler"><button type="submit">Kod gönder</button></div></form>' +
      '<form id="g2" hidden><label>Gelen kod</label><input name="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required>' +
      '<div class="dugmeler"><button type="submit">Giriş yap</button><button type="button" class="ikincil" id="g-geri">Geri</button></div></form></div>';
    var eposta = '';
    el('#g1').onsubmit = async function (ev) {
      ev.preventDefault();
      var u = el('#g-url'); if (u && u.value.trim()) localStorage.setItem('notiself_api', Api.temizUrl(u.value));
      eposta = formVeri(ev.target).eposta; localStorage.setItem('notiself_eposta', eposta);
      var b = ev.target.querySelector('button'); b.disabled = true;
      try { var r = await Api.cagir('kodIste', { eposta: eposta }); bildir(r.mesaj || 'Kod gönderildi.'); el('#g1').hidden = true; el('#g2').hidden = false; el('#g2 input').focus(); }
      catch (e) { hata(e); } finally { b.disabled = false; }
    };
    el('#g2').onsubmit = async function (ev) {
      ev.preventDefault();
      try {
        var r = await Api.cagir('kodDogrula', { eposta: eposta, kod: formVeri(ev.target).kod, cihaz: navigator.userAgent.slice(0, 80) });
        Api.tokenKaydet(r.token);
        localStorage.setItem('notiself_rol', r.rol);
        if (r.rol !== 'Koç') { location.hash = '#/p'; return; }
        yukleniyor('Teknik kütüphanesi yükleniyor…');
        await baslangicYukle(true);
        location.hash = '#/bugun';
      } catch (e) { hata(e); }
    };
    el('#g-geri').onclick = function () { el('#g1').hidden = false; el('#g2').hidden = true; };
  };

  // ---------------- Bugün ----------------
  var KUYRUK_ADI = { WA_SEANS: 'Seans hatırlatması', WA_ODEME: 'Ödeme hatırlatması', WA_GECERLILIK: 'Süre ve seans uyarısı', WA_TEKLIF: 'Kimya sonrası takip' };
  // Kuyruk açıklamasındaki ISO tarihleri okunur hale getirir; tür adı açıklamada zaten geçiyorsa tekrarlamaz
  function aciklamaYaz(q) {
    var ad = KUYRUK_ADI[q.tur] || q.tur, a = String(q.aciklama || '');
    a = a.replace(/(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2})?/g, function (m) { return tarih(m, true); });
    if (!a) return ad;
    return a.toLocaleLowerCase('tr').indexOf(ad.toLocaleLowerCase('tr')) === 0 ? a : ad + ', ' + a;
  }
  EKRANLAR.bugun = async function () {
    yukleniyor();
    await baslangicYukle(false);
    var b = await Api.hizli('bugun', {}, tazele());
    var d0 = tarihNesne(b.bugun);
    var simdi = new Date(); var simdiSaat = ('0' + simdi.getHours()).slice(-2) + ':' + ('0' + simdi.getMinutes()).slice(-2);
    var bugunStr = bugun();

    // Gün özeti cümlesi
    var planli = (b.rota || []).filter(function (x) { return x.durum === 'Planlandı'; }).length;
    var parcalar = [];
    parcalar.push(planli ? planli + ' seansın var' : 'Bugün seans yok');
    if (b.kuyruk.length) parcalar.push(b.kuyruk.length + ' mesaj gönderilmeyi bekliyor');
    if (b.geciken_eylemler.length) parcalar.push(b.geciken_eylemler.length + ' eylemin süresi geçti');
    var ozet = parcalar.join(', ') + '.';
    if (b.ay && b.ay.geciken_odeme) ozet += ' ' + b.ay.geciken_odeme + ' ödeme gecikti.';

    var s = '<section class="gun-bas"><h1 class="gun"><span class="gun-adi">' + GUN_TAM[d0.getDay()] + '</span> ' + d0.getDate() + ' ' + AY_TAM[d0.getMonth()] + '</h1>' +
      '<p class="gun-ozet">' + h(ozet) + '</p></section>';

    // İlk adımlar (kurulum tamamlanana kadar)
    var k = b.kurulum || {};
    var adimlar = [
      { tamam: k.danisan > 0, baslik: 'İlk danışanını ekle', metin: 'Aday ya da aktif danışanlarını kaydet; program ve seanslar onlara bağlanır.', link: '#/danisan-form', dugme: 'Danışan ekle' },
      { tamam: k.program > 0, baslik: 'Program ya da teklif aç', metin: 'Danışan kartında ürünü seç; indirim, taksit ve geçerlilik kendiliğinden hesaplanır.', link: '#/danisanlar', dugme: 'Danışanlara git' },
      { tamam: !!k.takvim, baslik: 'Randevu takvimini bağla', metin: 'Google Takvim randevu sayfalarının başlığında "' + (k.anahtar_kimya || 'Kimya') + '" ya da "' + (k.anahtar_seans || 'Gelişim Seansı') + '" geçtiğinde randevular 15 dakikada bir buraya düşer. İlk randevu geldiğinde bu adım tamamlanır.' },
      { tamam: !!k.form, baslik: 'Hazırlık formunu ekle', metin: 'Veri tablosundaki Ayarlar sayfasında HAZIRLIK_FORM_URL satırına form bağlantısını yapıştır; seanstan bir gün önce danışana e-postayla gider.' }
    ];
    var kalan = adimlar.filter(function (x) { return !x.tamam; }).length;
    if (kalan && !localStorage.getItem('notiself_ilk_adim_gizle')) {
      s += '<section class="kart ilk-adim"><div class="kart-bas"><h2>İlk adımlar</h2><button class="metin-d" id="ilk-gizle">Gizle</button></div><ol>' + adimlar.map(function (x) {
        return '<li class="' + (x.tamam ? 'tamam' : '') + '"><div><b>' + h(x.baslik) + '</b><p class="kucuk">' + h(x.metin) + '</p>' +
          (!x.tamam && x.link ? '<a class="dugme ikincil kucuk-d" href="' + x.link + '">' + h(x.dugme) + '</a>' : '') + '</div></li>';
      }).join('') + '</ol></section>';
    }

    // Günün rotası
    var siradakiBulundu = false;
    var rota = (b.rota || []).map(function (x) {
      var sa = saat(x.tarih_saat), sinif = '';
      if (x.durum === 'Yapıldı' || x.durum === 'Bildirimsiz iptal – sayılır') sinif = 'gecti';
      else if (sa < simdiSaat && x.durum === 'Planlandı') sinif = 'bekliyor';
      else if (!siradakiBulundu) { sinif = 'sira'; siradakiBulundu = true; }
      var alt = [x.tur, x.urun, x.yontem].filter(Boolean).join(', ');
      return '<li class="' + sinif + '"><time>' + h(sa) + '</time><a href="#/seans/' + h(x.seans_id) + '"><b>' + h(x.danisan_ad || (x.urun ? x.urun + ' grubu' : 'Takım seansı')) + '</b>' +
        '<span class="kucuk">' + h(alt) + (sinif === 'bekliyor' ? ' · durumu işaretle' : '') + (sinif === 'gecti' ? ' · ' + h(x.durum.toLocaleLowerCase('tr')) : '') + '</span></a></li>';
    }).join('');
    var rotaKart = '<section class="kart rota-kart"><h2>Günün rotası</h2>' + (rota ? '<ol class="rota">' + rota + '</ol>' :
      '<p class="bos">Bugün planlı seans yok.' + (b.sonraki ? ' Sıradaki: <a href="#/seans/' + h(b.sonraki.seans_id) + '">' + h(tarih(b.sonraki.tarih_saat, true)) + ', ' + h(b.sonraki.danisan_ad || b.sonraki.urun) + '</a>' : '') + '</p>') + '</section>';

    var mesajKart = '<section class="kart"><h2>Gönderilecek mesajlar</h2>' + (b.kuyruk.length ? b.kuyruk.map(function (q) {
      return '<div class="satir"><div class="ana"><b>' + h(q.danisan_ad) + '</b><span class="kucuk">' + h(aciklamaYaz(q)) + '</span></div>' +
        '<button class="wa kucuk-d" data-wa="' + h(q.is_id) + '">WhatsApp</button><button class="ikincil kucuk-d" data-atla="' + h(q.is_id) + '">Atla</button></div>';
    }).join('') : '<p class="bos">Bekleyen mesaj yok. Hatırlatmalar seanstan ve vadeden önce burada hazır olur.</p>') + '</section>';

    // Bu hafta
    var haftaKart = '<section class="kart"><h2>Bu hafta</h2><div class="hafta">' + (b.hafta || []).map(function (g, i) {
      var t = tarihNesne(g.gun), noktalar = '';
      for (var j = 0; j < Math.min(g.sayi, 4); j++) noktalar += '<i></i>';
      return '<div class="gunk' + (i === 0 ? ' bugun' : '') + (g.sayi ? '' : ' bos-gun') + '" title="' + g.sayi + ' seans"><span>' + GUNLER[t.getDay()] + '</span><b>' + t.getDate() + '</b><em>' + noktalar + (g.sayi > 4 ? '+' : '') + '</em></div>';
    }).join('') + '</div></section>';

    // Ay özeti
    var ay = b.ay || {};
    var ayKart = '<section class="kart"><h2>' + AY_TAM[d0.getMonth()] + ' özeti</h2><dl class="ozet-liste">' +
      '<div><dt>Aktif danışan</dt><dd>' + (ay.aktif_danisan || 0) + '</dd></div>' +
      '<div><dt>Aktif program</dt><dd>' + (b.aktif_program || 0) + '</dd></div>' +
      '<div><dt>Bu ay yapılan seans</dt><dd>' + (ay.yapilan_seans || 0) + '</dd></div>' +
      '<div><dt>Bu ay tahsilat</dt><dd class="para">' + para(ay.tahsil) + '</dd></div>' +
      '<div><dt>Bekleyen tahsilat</dt><dd class="para">' + para(ay.bekleyen) + (ay.geciken_odeme ? ' <span class="etiket kirmizi">' + ay.geciken_odeme + ' gecikti</span>' : '') + '</dd></div></dl></section>';

    var odemeKart = '<section class="kart"><h2>Vadesi gelen ödemeler</h2>' + (b.odemeler.length ? b.odemeler.map(function (o) {
      var f = gunFark(bugunStr, o.vade), ne = f < 0 ? (-f) + ' gün geçti' : f === 0 ? 'bugün' : f + ' gün sonra';
      return '<div class="satir"><div class="ana"><b>' + h(o.danisan_ad) + '</b><span class="kucuk">' + h(o.taksit_no) + '. taksit, ' + ne + '</span></div><span class="para">' + para(o.tahsil_edilecek) + '</span>' + durumEtiketi(o.durum) + '</div>';
    }).join('') + '<div class="dugmeler"><a class="dugme ikincil kucuk-d" href="#/odemeler">Tüm ödemeler</a></div>' : '<p class="bos">Önümüzdeki 7 günde vade yok.</p>') + '</section>';

    var eylemKart = b.geciken_eylemler.length ? '<section class="kart"><h2>Süresi geçen eylemler</h2>' + b.geciken_eylemler.map(function (e) {
      return '<a class="satir bag" href="#/danisan/' + h(e.danisan_id) + '"><div class="ana"><b>' + h(e.ne) + '</b><span class="kucuk">' + h(e.danisan_ad) + ', ' + h(tarih(e.bitis_tarihi)) + '</span></div></a>';
    }).join('') + '</section>' : '';

    var yanitKart = (b.yeni_yanitlar && b.yeni_yanitlar.length) ? '<section class="kart"><h2>Yeni form yanıtları</h2>' + b.yeni_yanitlar.map(function (y) {
      return '<a class="satir bag" href="#/danisan/' + h(y.danisan_id) + '"><div class="ana"><b>' + h(y.danisan_ad) + '</b><span class="kucuk">' + h(y.baslik) + (y.gonderim ? ', ' + h(tarih(y.gonderim, true)) : '') + '</span></div><span class="etiket altin">yeni</span></a>';
    }).join('') + '</section>' : '';
    s += '<div class="izgara"><div>' + rotaKart + yanitKart + mesajKart + eylemKart + '</div><div>' + haftaKart + ayKart + odemeKart + '</div></div>';
    E.innerHTML = s;
    var gz = el('#ilk-gizle'); if (gz) gz.onclick = function () { localStorage.setItem('notiself_ilk_adim_gizle', '1'); var x = el('.ilk-adim'); if (x) x.remove(); };
    hepsi('[data-wa]').forEach(function (b) { b.onclick = async function () { await mesaj({ is_id: b.dataset.wa }); EKRANLAR.bugun(); }; });
    hepsi('[data-atla]').forEach(function (b) { b.onclick = async function () { try { await Api.cagir('kuyrukIsaretle', { is_id: b.dataset.atla, durum: 'Atlandı' }); EKRANLAR.bugun(); } catch (e) { hata(e); } }; });
    Api.onYukle('oku', OKU.danisanlar); Api.onYukle('oku', OKU.odemeler);
  };

  // ---------------- Danışanlar ----------------
  EKRANLAR.danisanlar = async function (_, q) {
    yukleniyor();
    var r = await Api.hizli('oku', OKU.danisanlar, tazele());
    var filtreDurum = q.durum || 'Aktif';
    function ciz() {
      var ara = (el('#ara') && el('#ara').value || '').toLocaleLowerCase('tr');
      var liste = r.Danisanlar.filter(function (d) {
        return (filtreDurum === 'Tümü' || d.durum === filtreDurum) && (!ara || (d.ad_soyad + ' ' + d.eposta + ' ' + d.telefon).toLocaleLowerCase('tr').indexOf(ara) !== -1);
      }).sort(function (a, b) { return a.ad_soyad.localeCompare(b.ad_soyad, 'tr'); });
      var bugunS = bugun();
      el('#liste').innerHTML = liste.length ? liste.map(function (d) {
        var p = r.Programlar.filter(function (x) { return x.danisan_id === d.danisan_id && x.durum === 'Aktif'; })[0];
        var sonraki = (r.Seanslar || []).filter(function (x) { return x.danisan_id === d.danisan_id && x.durum === 'Planlandı' && String(x.tarih_saat).slice(0, 10) >= bugunS; })
          .sort(function (a, b) { return a.tarih_saat < b.tarih_saat ? -1 : 1; })[0];
        var alt = [];
        if (p) alt.push(p.urun_kodu + ', ' + Math.max(0, sayi(p.seans_hakki) - sayi(p.kullanilan)) + ' seans kaldı');
        else alt.push(d.tur);
        if (sonraki) alt.push('sıradaki ' + tarih(sonraki.tarih_saat, true));
        if (d.alti18 === 'E') alt.push('18 yaş altı');
        return '<a class="satir bag kisi" href="#/danisan/' + h(d.danisan_id) + '"><span class="avatar">' + h(basHarf(d.ad_soyad)) + '</span><div class="ana"><b>' + h(d.ad_soyad) + '</b><span class="kucuk">' + h(alt.join(' · ')) + '</span>' +
          (p ? patika(p.seans_hakki, p.kullanilan) : '') + '</div>' + durumEtiketi(d.durum) + '</a>';
      }).join('') : '<div class="bos">Kayıt yok.</div>';
    }
    E.innerHTML = '<h1>Danışanlar</h1><div class="kart"><input id="ara" placeholder="Ad, e-posta, telefon ara">' +
      '<div class="cipler" style="margin-top:.6rem">' + ['Aktif', 'Aday', 'Mezun', 'Pasif', 'Tümü'].map(function (d) { return '<button class="cip' + (d === filtreDurum ? ' secili' : '') + '" data-d="' + d + '">' + d + '</button>'; }).join('') + '</div>' +
      '<div id="liste" style="margin-top:.5rem"></div></div>' +
      '<div class="kart"><h2>Kurumlar</h2>' + (r.Kurumlar.length ? r.Kurumlar.map(function (k) {
        var n = r.Programlar.filter(function (p) { return p.kurum_id === k.kurum_id && p.durum === 'Aktif'; }).length;
        return '<a class="satir" style="text-decoration:none;color:inherit" href="#/kurum/' + h(k.kurum_id) + '"><div class="ana"><b>' + h(k.ad) + '</b><span class="kucuk">' + h(k.tur) + ' · ' + n + ' aktif program</span></div></a>';
      }).join('') : '<div class="bos">Kurum yok.</div>') + '<div class="dugmeler"><a class="dugme ikincil" href="#/kurum-form">+ Yeni kurum</a></div></div>';
    el('#ara').oninput = ciz;
    hepsi('[data-d]').forEach(function (b) { b.onclick = function () { filtreDurum = b.dataset.d; hepsi('[data-d]').forEach(function (x) { x.classList.toggle('secili', x === b); }); ciz(); }; });
    ciz();
  };

  // ---------------- Danışan formu ----------------
  EKRANLAR['danisan-form'] = async function (id, q) {
    yukleniyor();
    var r = await Api.hizli('oku', { sayfalar: ['Danisanlar', 'Veliler', 'Kurumlar'] });
    var d = r.Danisanlar.filter(function (x) { return x.danisan_id === id; })[0] || { tur: q.kurum ? 'Kurum katılımcısı' : 'Bireysel', kurum_id: q.kurum || '', alti18: 'H', durum: 'Aday' };
    var v = r.Veliler.filter(function (x) { return x.veli_id === d.veli_id; })[0] || {};
    E.innerHTML = '<h1>' + (id ? 'Danışanı düzenle' : 'Yeni danışan') + '</h1><form class="kart" id="f">' +
      '<label>Tür</label>' + sec('tur', d.tur, ['Bireysel', 'Sporcu', 'Kurum katılımcısı', 'Atölye katılımcısı']) +
      '<label>Ad soyad</label><input name="ad_soyad" required value="' + h(d.ad_soyad) + '">' +
      '<div class="iki"><div><label>Hitap</label><input name="hitap" value="' + h(d.hitap) + '"></div><div><label>Durum</label>' + sec('durum', d.durum, ['Aday', 'Aktif', 'Mezun', 'Pasif']) + '</div></div>' +
      '<div class="iki"><div><label>Telefon</label><input name="telefon" type="tel" value="' + h(d.telefon) + '"></div><div><label>E-posta</label><input name="eposta" type="email" value="' + h(d.eposta) + '"></div></div>' +
      '<div class="iki"><div><label>18 yaş altı</label>' + sec('alti18', d.alti18, [['H', 'Hayır'], ['E', 'Evet']]) + '</div><div><label>Doğum tarihi</label><input name="dogum_tarihi" type="date" value="' + h(d.dogum_tarihi) + '"></div></div>' +
      '<div id="veli" ' + (d.alti18 === 'E' ? '' : 'hidden') + '><h3 style="margin-top:.8rem">Veli</h3><input type="hidden" name="veli_id" value="' + h(v.veli_id) + '">' +
      '<label>Veli ad soyad</label><input name="veli_ad_soyad" value="' + h(v.ad_soyad) + '">' +
      '<div class="iki"><div><label>Veli telefon</label><input name="veli_telefon" type="tel" value="' + h(v.telefon) + '"></div><div><label>Veli e-posta</label><input name="veli_eposta" type="email" value="' + h(v.eposta) + '"></div></div>' +
      '<label>Yakınlık</label><input name="veli_yakinlik" value="' + h(v.yakinlik) + '"></div>' +
      '<label>Kurum</label>' + sec('kurum_id', d.kurum_id, r.Kurumlar.map(function (k) { return [k.kurum_id, k.ad]; }), '— yok —') +
      '<div class="iki"><div><label>Segment</label>' + sec('segment', d.segment, [['A', 'A · Genç sporcu'], ['B', 'B · Sporcu velisi'], ['C', 'C · Spor/eğitim kurumu'], ['D', 'D · Profesyonel'], ['E', 'E · Şirket']], '—') + '</div>' +
      '<div><label>Kaynak</label>' + sec('kaynak', d.kaynak, ['Web', 'LinkedIn', 'Instagram', 'Referans', 'Kulüp', 'BNI', 'Randevu sayfası', 'Diğer'], '—') + '</div></div>' +
      '<label>Meslek / rol / branş</label><input name="meslek_rol" value="' + h(d.meslek_rol) + '">' +
      '<label>İletişim tercihi</label>' + sec('iletisim_tercihi', d.iletisim_tercihi, ['WhatsApp', 'Telefon', 'E-posta', 'SMS'], '—') +
      '<label>Kısa not (yapay zekâya gitmez, sağlık bilgisi yazmayın)</label><input name="kisa_not" value="' + h(d.kisa_not) + '">' +
      '<div class="dugmeler"><button type="submit">Kaydet</button><button type="button" class="ikincil" onclick="history.back()">Vazgeç</button></div></form>';
    el('[name=alti18]').onchange = function () { el('#veli').hidden = this.value !== 'E'; };
    el('#f').onsubmit = async function (ev) {
      ev.preventDefault();
      var f = formVeri(ev.target);
      var veli = f.alti18 === 'E' ? { veli_id: f.veli_id, ad_soyad: f.veli_ad_soyad, telefon: f.veli_telefon, eposta: f.veli_eposta, yakinlik: f.veli_yakinlik } : null;
      ['veli_id', 'veli_ad_soyad', 'veli_telefon', 'veli_eposta', 'veli_yakinlik'].forEach(function (k) { delete f[k]; });
      if (id) f.danisan_id = id;
      try { var k = await Api.cagir('danisanKaydet', { danisan: f, veli: veli }); bildir('Kaydedildi.'); location.hash = '#/danisan/' + k.danisan_id; } catch (e) { hata(e); }
    };
  };

  // ---------------- Kurum ----------------
  EKRANLAR['kurum-form'] = async function (id) {
    yukleniyor();
    var r = await Api.hizli('oku', { sayfalar: ['Kurumlar'] });
    var k = r.Kurumlar.filter(function (x) { return x.kurum_id === id; })[0] || { tur: 'Şirket', kamu: 'H' };
    E.innerHTML = '<h1>' + (id ? 'Kurumu düzenle' : 'Yeni kurum') + '</h1><form class="kart" id="f">' +
      '<label>Kurum adı</label><input name="ad" required value="' + h(k.ad) + '">' +
      '<div class="iki"><div><label>Tür</label>' + sec('tur', k.tur, ['Şirket', 'Kulüp', 'Okul', 'Spor okulu']) + '</div><div><label>Kamu kurumu</label>' + sec('kamu', k.kamu, [['H', 'Hayır'], ['E', 'Evet']]) + '</div></div>' +
      '<div class="iki"><div><label>Vergi dairesi</label><input name="vergi_dairesi" value="' + h(k.vergi_dairesi) + '"></div><div><label>Vergi no</label><input name="vergi_no" value="' + h(k.vergi_no) + '"></div></div>' +
      '<label>Adres</label><input name="adres" value="' + h(k.adres) + '">' +
      '<label>Yetkili</label><input name="yetkili_ad" value="' + h(k.yetkili_ad) + '">' +
      '<div class="iki"><div><label>Yetkili e-posta</label><input name="yetkili_eposta" type="email" value="' + h(k.yetkili_eposta) + '"></div><div><label>Yetkili telefon</label><input name="yetkili_telefon" type="tel" value="' + h(k.yetkili_telefon) + '"></div></div>' +
      '<div class="dugmeler"><button type="submit">Kaydet</button><button type="button" class="ikincil" onclick="history.back()">Vazgeç</button></div></form>';
    el('#f').onsubmit = async function (ev) {
      ev.preventDefault(); var f = formVeri(ev.target); if (id) f.kurum_id = id;
      try { var x = await Api.cagir('kaydet', { sayfa: 'Kurumlar', kayit: f }); location.hash = '#/kurum/' + x.kurum_id; } catch (e) { hata(e); }
    };
  };

  EKRANLAR.kurum = async function (id) {
    yukleniyor();
    var r = await Api.hizli('oku', { sayfalar: ['Kurumlar', 'Programlar', 'Danisanlar', 'Odemeler'] }, tazele());
    var k = r.Kurumlar.filter(function (x) { return x.kurum_id === id; })[0];
    if (!k) { E.innerHTML = '<div class="kart">Kurum bulunamadı.</div>'; return; }
    var prog = r.Programlar.filter(function (p) { return p.kurum_id === id; });
    var uyeler = r.Danisanlar.filter(function (d) { return d.kurum_id === id; });
    E.innerHTML = '<h1>' + h(k.ad) + '</h1><div class="kart"><span class="etiket">' + h(k.tur) + '</span> ' + (k.kamu === 'E' ? '<span class="etiket altin">Kamu</span>' : '') +
      '<p class="kucuk">Yetkili: ' + h(k.yetkili_ad) + ' · ' + h(k.yetkili_eposta) + ' · ' + h(k.yetkili_telefon) + '</p>' +
      '<div class="dugmeler"><a class="dugme" href="#/program-yeni?k=' + h(id) + '">+ Program / teklif</a><a class="dugme ikincil" href="#/danisan-form?kurum=' + h(id) + '">+ Katılımcı</a><a class="dugme ikincil" href="#/kurum-form/' + h(id) + '">Düzenle</a></div></div>' +
      '<div class="kart"><h2>Programlar</h2>' + (prog.length ? prog.map(programSatiri).join('') : '<div class="bos">Program yok.</div>') + '</div>' +
      '<div class="kart"><h2>Katılımcılar</h2>' + (uyeler.length ? uyeler.map(function (d) {
        return '<a class="satir" style="text-decoration:none;color:inherit" href="#/danisan/' + h(d.danisan_id) + '"><div class="ana"><b>' + h(d.ad_soyad) + '</b><span class="kucuk">' + h(d.meslek_rol) + '</span></div>' + durumEtiketi(d.durum) + '</a>';
      }).join('') : '<div class="bos">Katılımcı yok.</div>') + '</div>';
    programDugmeleri();
  };

  var BELGE_AD = { AYDINLATMA: 'Aydınlatma Metni', ACIK_RIZA_OZEL: 'Özel nitelikli veri açık rızası', ACIK_RIZA_DIGER: 'Açık rıza formu', SOZLESME: 'Hizmet sözleşmesi' };
  var MADDE_AD = { okudum: 'okudu', ozel_nitelikli: 'özel nitelikli veri', ticari_ileti: 'ticari ileti', yurt_disi: 'yurt dışı aktarım', gorsel_isitsel: 'görsel ve işitsel kayıt', kabul: 'kabul' };
  function portalKarti(k, d, id) {
    var P = k.portal, veliVar = !!k.veli;
    var erisim = P.kullanicilar.length ? P.kullanicilar.map(function (u) {
      var durum = u.aktif !== 'E' ? 'erişim kapalı' : u.son_giris ? 'son giriş ' + tarih(u.son_giris, true) : 'davet edildi ' + tarih(u.davet_tarihi) + ', henüz giriş yok';
      return '<div class="satir"><div class="ana"><b>' + h(u.rol) + '</b><span class="kucuk">' + h(u.eposta) + ', ' + h(durum) + '</span></div>' + (u.aktif === 'E' ? '<button class="kucuk-d ikincil" data-pk="' + h(u.kullanici_id) + '">Erişimi kapat</button>' : '') + '</div>';
    }).join('') : '<p class="bos">Henüz danışan alanı erişimi yok.</p>';
    var aktifRol = function (r) { return P.kullanicilar.some(function (u) { return u.rol === r && u.aktif === 'E'; }); };
    var davet = '<div class="dugmeler">' +
      (aktifRol('Danışan') ? '' : (d.eposta ? '<button class="ikincil" data-davet="Danışan">' + (d.alti18 === 'E' ? 'Sporcuyu davet et' : 'Davet et') + '</button>' : '<span class="kucuk">Davet için danışanın e-postası gerekli.</span>')) +
      (veliVar && !aktifRol('Veli') ? (k.veli.eposta ? '<button class="ikincil" data-davet="Veli">Veliyi davet et</button>' : '<span class="kucuk">Veli daveti için velinin e-postası gerekli.</span>') : '') + '</div>';
    var formSec = '<form id="fa" class="form-ata"><label>Form gönder</label><select name="form_kodu">' + P.katalog.map(function (f) { return '<option value="' + h(f.kod) + '" data-hedef="' + h(f.hedef) + '">' + h(f.kod + ' ' + f.baslik) + '</option>'; }).join('') + '</select>' +
      '<div class="iki"><div><label>Kime</label><select name="hedef_rol"><option>Danışan</option>' + (veliVar ? '<option>Veli</option>' : '') + '</select></div><div><label>Son tarih</label><input type="date" name="son_tarih"></div></div>' +
      '<div id="fa-asama" hidden><label>Aşama</label><select name="asama"><option>Ön</option><option>Ara</option><option>Son</option></select></div>' +
      '<label class="satir-onay"><input type="checkbox" name="bildir" checked> E-postayla haber ver</label><div class="dugmeler"><button type="submit">Formu gönder</button></div></form>';
    var gorevler = P.gorevler.length ? P.gorevler.slice().reverse().map(function (g) {
      var alt = [g.hedef_rol, g.durum === 'Tamamlandı' ? 'gönderildi ' + tarih(g.gonderim, true) : (g.son_tarih ? 'son tarih ' + tarih(g.son_tarih) : 'bekliyor'), g.paylasim === 'E' ? 'veliyle paylaşıldı' : ''].filter(Boolean).join(', ');
      return '<div class="gorev"><div class="satir"><div class="ana"><b>' + h(g.baslik) + '</b><span class="kucuk">' + h(alt) + '</span></div>' +
        (g.durum === 'Tamamlandı' ? (g.okundu !== 'E' ? '<span class="etiket altin">yeni</span>' : '') + '<button class="kucuk-d" data-yanit="' + h(g.gorev_id) + '">Yanıtı aç</button>' : '<span class="etiket">Bekliyor</span><button class="kucuk-d ikincil" data-giptal="' + h(g.gorev_id) + '">İptal</button>') +
        '</div><div class="yanit-alan" id="ya-' + h(g.gorev_id) + '"></div></div>';
    }).join('') : '<p class="bos">Gönderilmiş form yok.</p>';
    var son = {}; P.onaylar.forEach(function (o) { son[o.belge + '|' + o.madde] = o; });
    var onaylar = Object.keys(son).length ? Object.keys(son).map(function (key) { var o = son[key];
      return '<div class="satir"><div class="ana"><b>' + h(BELGE_AD[o.belge] || o.belge) + '</b><span class="kucuk">' + h(MADDE_AD[o.madde] || o.madde) + ', ' + h(tarih(o.onay_tarih_saat, true)) + ', sürüm ' + h(o.belge_surumu) + '</span></div><span class="etiket ' + (o.karar === 'Onaylıyorum' ? 'yesil' : 'kirmizi') + '">' + (o.karar === 'Onaylıyorum' ? 'Onay' : 'Ret') + '</span></div>'; }).join('') : '<p class="bos">Henüz onay yok.' + (d.alti18 === 'E' ? ' 18 yaş altında onayları veli verir.' : '') + '</p>';
    return '<div class="kart portal-kart"><h2>Danışan alanı</h2><h3>Erişim</h3>' + erisim + davet + '<h3>Formlar</h3>' + gorevler + formSec + '<h3>Onaylar</h3>' + onaylar + '</div>';
  }
  function portalKartiBagla(k, d, id) {
    hepsi('[data-davet]').forEach(function (b) { b.onclick = async function () {
      try { var r = await Api.cagir('portalDavet', { danisan_id: id, kime: b.dataset.davet }); bildir(r.eposta + ' adresine davet ' + (r.eposta_gitti ? 'gönderildi.' : 'hazırlandı.')); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
    hepsi('[data-pk]').forEach(function (b) { b.onclick = async function () {
      if (!confirm('Bu kişinin danışan alanına erişimi kapatılsın mı?')) return;
      try { await Api.cagir('portalErisimKapat', { kullanici_id: b.dataset.pk, danisan_id: id }); bildir('Erişim kapatıldı.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
    var fa = el('#fa');
    if (fa) {
      var hedefAyarla = function () { var o = fa.form_kodu.selectedOptions[0]; if (o) Array.prototype.forEach.call(fa.hedef_rol.options, function (x) { if (x.text === o.dataset.hedef) fa.hedef_rol.value = x.text; }); el('#fa-asama').hidden = fa.form_kodu.value !== 'YC'; };
      fa.form_kodu.onchange = hedefAyarla; hedefAyarla();
      fa.onsubmit = async function (ev) { ev.preventDefault();
        var v = formVeri(fa); v.danisan_id = id; v.bildir = fa.bildir.checked; if (v.form_kodu !== 'YC') delete v.asama;
        try { var r = await Api.cagir('formAta', v); bildir(r.eposta_gitti ? 'Form gönderildi ve e-postayla haber verildi.' : r.portal_kullanicisi_var ? 'Form gönderildi.' : 'Form hazır; kişi davet edilince görecek.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } };
    }
    hepsi('[data-giptal]').forEach(function (b) { b.onclick = async function () { try { await Api.cagir('formGorevIptal', { gorev_id: b.dataset.giptal }); bildir('Form iptal edildi.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
    hepsi('[data-yanit]').forEach(function (b) { b.onclick = async function () {
      var alan = el('#ya-' + b.dataset.yanit);
      if (alan.innerHTML) { alan.innerHTML = ''; return; }
      try { var r = await Api.cagir('formYanitKoc', { gorev_id: b.dataset.yanit }); alan.innerHTML = yanitGorunum(r.sorular, r.yanitlar); var et = b.parentNode.querySelector('.etiket.altin'); if (et) et.remove(); } catch (e) { hata(e); } }; });
  }
  function yanitGorunum(sorular, y) {
    var html = '', bolum = '', bos = true;
    sorular.forEach(function (q) {
      if (q.tip === 'bolum') { bolum = '<h4>' + h(q.soru_metni) + '</h4>'; return; }
      var v = y[q.soru_kodu]; if (v === undefined || v === '') return;
      bos = false; html += bolum; bolum = '';
      html += '<div class="yanit"><span class="kucuk">' + h(q.soru_metni) + '</span><p>' + h(q.tip === 'onay' ? (v === 'E' ? 'Onaylandı' : 'Onaylanmadı') : q.tip === 'tarih' ? tarih(v) : v) + '</p></div>';
    });
    return bos ? '<p class="bos">Yanıt boş.</p>' : html;
  }
  function programSatiri(p) {
    var kalan = sayi(p.seans_hakki) - sayi(p.kullanilan);
    var secenek = { 'Aktif': ['Dondurulmuş', 'Tamamlandı', 'İptal'], 'Dondurulmuş': ['Aktif'], 'Teklif': ['Aktif', 'İptal'], 'Süresi doldu': ['Tamamlandı'] }[p.durum] || [];
    return '<div class="satir"><div class="ana"><b>' + h(p.urun_kodu) + ' · ' + h(p.ad) + '</b><span class="kucuk">' + kalan + '/' + h(p.seans_hakki) + ' seans kaldı' +
      (p.gecerlilik_bitis ? ' · bitiş ' + h(tarih(p.gecerlilik_bitis)) : '') + ' · ' + para(p.tahsil_edilecek) + (p.indirim_turu && p.indirim_turu !== 'Yok' ? ' · ' + h(p.indirim_turu) : '') + '</span></div>' +
      durumEtiketi(p.durum) + (secenek.length ? '<select class="kucuk-d" data-pd="' + h(p.program_id) + '" style="width:auto"><option value="">Durum…</option>' + secenek.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' : '') + '</div>';
  }
  function programDugmeleri(sonra) {
    hepsi('[data-pd]').forEach(function (s) {
      s.onchange = async function () {
        if (!s.value) return;
        var not = s.value === 'Dondurulmuş' ? prompt('Dondurma gerekçesi (belgeli sağlık/sakatlık ya da sınav dönemi; en fazla 4 hafta):') : '';
        if (s.value === 'Dondurulmuş' && not === null) { s.value = ''; return; }
        if (s.value === 'İptal' && !confirm('Program iptal edilsin mi?')) { s.value = ''; return; }
        try { await Api.cagir('programDurum', { program_id: s.dataset.pd, durum: s.value, not: not }); bildir('Program: ' + s.value); yonlendir(); } catch (e) { hata(e); s.value = ''; }
      };
    });
  }

  // ---------------- Danışan kartı ----------------
  EKRANLAR.danisan = async function (id) {
    yukleniyor();
    var k = await Api.hizli('danisanKarti', { danisan_id: id }, tazele());
    var d = k.danisan;
    var aktifler = k.programlar.filter(function (p) { return p.durum === 'Aktif'; });
    var tel = k.veli && d.alti18 === 'E' ? k.veli.telefon : d.telefon;
    var bugunS = bugun();
    var ilerleme = aktifler.map(function (p) {
      var kalanGun = p.gecerlilik_bitis ? gunFark(bugunS, p.gecerlilik_bitis) : null;
      return '<div class="ilerleme"><div class="ilerleme-bas"><b>' + h(p.urun_kodu) + (p.ad ? ', ' + h(p.ad) : '') + '</b><span class="kucuk">' + h(p.kullanilan || 0) + ' / ' + h(p.seans_hakki) + ' seans</span></div>' +
        patika(p.seans_hakki, p.kullanilan, true) +
        (kalanGun !== null ? '<p class="kucuk' + (kalanGun <= 14 ? ' dikkat' : '') + '">Geçerlilik ' + h(tarih(p.gecerlilik_bitis)) + (kalanGun >= 0 ? ', ' + kalanGun + ' gün kaldı' : ', süresi geçti') + '</p>' : '') + '</div>';
    }).join('');
    var veliMi = d.alti18 === 'E' && k.veli;
    var arama = veliMi && k.veli.telefon ? k.veli.telefon : d.telefon;
    var eylemCubugu = '<div class="eylem-cubugu">' +
      '<button class="ec" id="ec-seans"><span aria-hidden="true">＋</span>Seans</button>' +
      '<a class="ec" href="#/program-yeni?d=' + h(id) + '"><span aria-hidden="true">₺</span>Program</a>' +
      (tel ? '<button class="ec wa-ec" id="wa-serbest"><span aria-hidden="true">✆</span>WhatsApp</button>' : '') +
      (arama ? '<a class="ec" href="tel:' + h(arama) + '"><span aria-hidden="true">☏</span>Ara</a>' : '') +
      '<a class="ec" href="#/danisan-form/' + h(id) + '"><span aria-hidden="true">✎</span>Düzenle</a></div>' +
      '<form id="wa-form" class="kart" hidden><label>' + (veliMi ? 'Veliye WhatsApp mesajı' : 'WhatsApp mesajı') + '</label><textarea name="metin" rows="3">Merhaba ' + h(veliMi ? (k.veli.ad_soyad || '').split(' ')[0] : (d.hitap || d.ad_soyad.split(' ')[0])) + ', </textarea>' +
      '<div class="dugmeler"><button class="wa" type="submit">WhatsApp\'ı aç</button><button class="ikincil" type="button" id="wa-iptal">Vazgeç</button></div></form>';
    var s = '<div class="kisi-bas"><span class="avatar buyuk">' + h(basHarf(d.ad_soyad)) + '</span><h1>' + h(d.ad_soyad) + '</h1></div>' + eylemCubugu + (ilerleme ? '<div class="kart">' + ilerleme + '</div>' : '') + '<div class="kart">' + durumEtiketi(d.durum) + ' <span class="etiket">' + h(d.tur) + '</span>' + (d.segment ? ' <span class="etiket">Segment ' + h(d.segment) + '</span>' : '') +
      (d.alti18 === 'E' ? ' <span class="etiket altin">18 yaş altı</span>' : '') +
      '<p class="kucuk">' + (d.meslek_rol ? h(d.meslek_rol) + '<br>' : '') + (d.telefon ? '<a href="tel:' + h(d.telefon) + '">' + h(d.telefon) + '</a> · ' : '') + (d.eposta ? '<a href="mailto:' + h(d.eposta) + '">' + h(d.eposta) + '</a>' : '') +
      (k.veli ? '<br>Veli: ' + h(k.veli.ad_soyad) + ' · <a href="tel:' + h(k.veli.telefon) + '">' + h(k.veli.telefon) + '</a>' : '') + (k.kurum ? '<br>Kurum: <a href="#/kurum/' + h(k.kurum.kurum_id) + '">' + h(k.kurum.ad) + '</a>' : '') + '</p>' +
      (d.kisa_not ? '<p class="kucuk">' + h(d.kisa_not) + '</p>' : '') +
      (k.saglik_var ? '<div class="dugmeler"><button class="ikincil" id="saglik">Sağlık yanıtları</button></div>' : '') + '<div id="saglik-alan"></div></div>';
    s += '<div class="kart"><h2>Programlar</h2>' + (k.programlar.length ? k.programlar.map(programSatiri).join('') : '<div class="bos">Program yok. Yeni danışana tek seans satılmaz; tek seans isteyene KH1 önerilir.</div>') +
      '<div class="dugmeler"><a class="dugme" href="#/program-yeni?d=' + h(id) + '">+ Program / teklif</a></div></div>';
    s += '<div class="kart"><h2>Seanslar</h2>' + (k.seanslar.length ? k.seanslar.slice().reverse().map(function (x) {
      var not = k.notlar.filter(function (n) { return n.seans_id === x.seans_id; })[0];
      return '<a class="satir" style="text-decoration:none;color:inherit" href="#/seans/' + h(x.seans_id) + '"><div class="ana"><b>' + h(tarih(x.tarih_saat, true)) + ' · ' + h(x.tur) + '</b><span class="kucuk">' +
        h(x.yontem) + (not ? ' · not var' + (not.kirmizi_bayrak ? ' · ' + h(not.kirmizi_bayrak) : '') : '') + '</span></div>' + durumEtiketi(x.durum) + '</a>';
    }).join('') : '<div class="bos">Seans yok.</div>') +
      '<details id="ys-det"><summary>+ Yeni seans</summary><form id="ys"><label>Program</label>' + sec('program_id', aktifler.length ? aktifler[aktifler.length - 1].program_id : '', k.programlar.filter(function (p) { return p.durum === 'Aktif' || p.durum === 'Teklif'; }).map(function (p) { return [p.program_id, p.urun_kodu + ' · ' + p.ad]; }), '— Programsız (Kimya) —') +
      '<div class="iki"><div><label>Tür</label>' + sec('tur', aktifler.length ? 'Dönüşüm' : 'Kimya', ['Kimya', 'Keşif', 'Dönüşüm', 'Ara değerlendirme', 'Tamamlama', 'Veli görüşmesi', 'Üçlü görüşme', 'Takip']) + '</div>' +
      '<div><label>Yöntem</label>' + sec('yontem', 'Online', ['Online', 'Yüz yüze']) + '</div></div>' +
      '<div class="iki"><div><label>Tarih ve saat</label><input name="tarih_saat" type="datetime-local" required></div><div><label>Süre (dk)</label><input name="sure_dk" type="number" value="60"></div></div>' +
      '<label>Yer</label><input name="yer"><div class="dugmeler"><button type="submit">Seans ekle</button></div></form></details></div>';
    s += '<div class="kart"><h2>Eylem planı</h2>' + (k.eylemler.length ? k.eylemler.slice().reverse().map(eylemSatiri).join('') : '<div class="bos">Eylem yok.</div>') + '</div>';
    s += '<div class="kart"><h2>Ödemeler</h2>' + (k.odemeler.length ? k.odemeler.map(odemeSatiri).join('') : '<div class="bos">Ödeme planı yok.</div>') + '</div>';
    if (k.olcumler.length) s += '<div class="kart"><h2>Ölçümler</h2><table class="liste"><tr><th>Tarih</th><th>Araç</th><th>Aşama</th><th>Alan</th><th>Puan</th></tr>' + k.olcumler.map(function (o) {
      return '<tr><td>' + h(tarih(o.tarih)) + '</td><td>' + h(o.arac) + '</td><td>' + h(o.asama) + '</td><td>' + h(o.alan) + '</td><td>' + h(o.puan) + '</td></tr>';
    }).join('') + '</table></div>';
    if (k.portal) s += portalKarti(k, d, id);
    if (k.belgeler && k.belgeler.length) s += '<div class="kart"><h2>Belgeler</h2>' + k.belgeler.slice().sort(function (a, b) { return a.tarih < b.tarih ? 1 : -1; }).map(function (b) {
      var alt = [b.tur, b.tarih ? tarih(b.tarih) : ''].filter(Boolean).join(', ');
      return b.drive_dosya_id ? '<a class="satir bag" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + encodeURIComponent(b.drive_dosya_id) + '/view"><div class="ana"><b>' + h(b.ad) + '</b><span class="kucuk">' + h(alt) + '</span></div><span class="kucuk">Drive\'da aç</span></a><label class="portalda kucuk"><input type="checkbox" data-pb="' + h(b.belge_id) + '"' + (b.portalda === 'E' ? ' checked' : '') + '> Portalda göster</label>'
        : '<div class="satir"><div class="ana"><b>' + h(b.ad) + '</b><span class="kucuk">' + h(alt) + ', ' + h(b.dosya_adi) + '</span></div></div>';
    }).join('') + '</div>';
    E.innerHTML = s;
    programDugmeleri();
    eylemDugmeleri(); odemeDugmeleri();
    var ws = el('#wa-serbest'), wf = el('#wa-form');
    if (ws) ws.onclick = function () { wf.hidden = !wf.hidden; if (!wf.hidden) { var ta = wf.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } };
    if (wf) { wf.onsubmit = function (ev) { ev.preventDefault(); var m = wf.metin.value.trim(); if (m) mesaj({ danisan_id: id, metin: m }); wf.hidden = true; }; el('#wa-iptal').onclick = function () { wf.hidden = true; }; }
    if (k.portal) portalKartiBagla(k, d, id);
    hepsi('[data-pb]').forEach(function (c) { c.onchange = async function () { try { await Api.cagir('belgePortal', { belge_id: c.dataset.pb, portalda: c.checked }); bildir(c.checked ? 'Belge danışan alanında görünür.' : 'Belge danışan alanından kaldırıldı.'); } catch (e) { c.checked = !c.checked; hata(e); } }; });
    var ecs = el('#ec-seans'); if (ecs) ecs.onclick = function () { var dt = el('#ys-det'); if (dt) { dt.open = true; dt.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
    var sg = el('#saglik'); if (sg) sg.onclick = async function () {
      try {
        var r = await Api.cagir('saglikOku', { danisan_id: id });
        el('#saglik-alan').innerHTML = '<div class="uyari">Gizli bilgi; paylaşılmaz, yapay zekâya gitmez.</div>' + r.map(function (x) { return '<p class="kucuk">Tedavi/ilaç: ' + h(x.tedavi_ilac) + '<br>Psikolojik destek: ' + h(x.psikolojik_destek) + '<br>Enerji: ' + h(x.enerji_1_10) + ' · ' + h(tarih(x.tarih)) + '</p>'; }).join('');
      } catch (e) { hata(e); }
    };
    el('#ys').onsubmit = async function (ev) {
      ev.preventDefault(); var f = formVeri(ev.target); f.danisan_id = id;
      try { var x = await Api.cagir('seansKaydet', { seans: f }); location.hash = '#/seans/' + x.seans_id; } catch (e) { hata(e); }
    };
  };

  function eylemSatiri(e) {
    var gec = e.durum === 'Açık' && e.bitis_tarihi && e.bitis_tarihi < bugun();
    return '<div class="satir"><input type="checkbox" style="width:auto" data-ey="' + h(e.eylem_id) + '"' + (e.durum === 'Tamamlandı' ? ' checked' : '') + '>' +
      '<div class="ana"><b' + (e.durum === 'Tamamlandı' ? ' style="text-decoration:line-through;color:var(--soluk)"' : '') + '>' + h(e.ne) + '</b><span class="kucuk">' + h(e.alan) +
      (e.bitis_tarihi ? ' · ' + h(tarih(e.bitis_tarihi)) : '') + (e.onem_1_10 ? ' · önem ' + h(e.onem_1_10) + '/10' : '') + (e.eger_o_zaman ? '<br>' + h(e.eger_o_zaman) : '') + '</span></div>' +
      (gec ? '<span class="etiket kirmizi">Gecikti</span>' : '') + '</div>';
  }
  function eylemDugmeleri() {
    hepsi('[data-ey]').forEach(function (c) {
      c.onchange = async function () {
        try { await Api.cagir('eylemKaydet', { eylem: { eylem_id: c.dataset.ey, durum: c.checked ? 'Tamamlandı' : 'Açık', tamamlanma_tarihi: c.checked ? bugun() : '' } }); bildir(c.checked ? 'Eylem tamamlandı.' : 'Eylem yeniden açıldı.'); }
        catch (e) { hata(e); c.checked = !c.checked; }
      };
    });
  }
  function odemeSatiri(o) {
    return '<div class="satir"><div class="ana"><b>' + h(o.taksit_no) + '. taksit · ' + h(tarih(o.vade)) + '</b><span class="kucuk">' + (o.esmm_no ? 'e-SMM ' + h(o.esmm_no) + ' · ' : '') +
      (o.tahsil_tarihi ? 'tahsil ' + h(tarih(o.tahsil_tarihi)) : '') + (sayi(o.stopaj) ? ' · stopaj ' + para(o.stopaj) : '') + '</span></div><span class="para">' + para(o.tahsil_edilecek) + '</span>' + durumEtiketi(o.durum) +
      (o.durum !== 'Ödendi' ? '<button class="kucuk-d ikincil" data-od="' + h(o.odeme_id) + '">Ödendi</button>' : '') + '</div>';
  }
  function odemeDugmeleri() {
    hepsi('[data-od]').forEach(function (b) {
      b.onclick = async function () {
        var no = prompt('e-SMM numarası (sonra da girebilirsiniz):', '');
        if (no === null) return;
        try { await Api.cagir('odemeKaydet', { odeme: { odeme_id: b.dataset.od, durum: 'Ödendi', esmm_no: no, esmm_tarihi: no ? bugun() : '' } }); bildir('Ödeme işlendi.'); yonlendir(); } catch (e) { hata(e); }
      };
    });
  }

  // ---------------- Yeni program / teklif ----------------
  EKRANLAR['program-yeni'] = async function (_, q) {
    yukleniyor();
    var r = await Api.hizli('oku', { sayfalar: ['Danisanlar', 'Kurumlar'] });
    var kurum = q.k ? r.Kurumlar.filter(function (x) { return x.kurum_id === q.k; })[0] : null;
    var d = q.d ? r.Danisanlar.filter(function (x) { return x.danisan_id === q.d; })[0] : null;
    var urunler = S.urunler.filter(function (u) { return kurum ? u.kurumsal === 'E' || u.kod === 'G1' : u.kurumsal !== 'E'; });
    var uyeler = kurum ? r.Danisanlar.filter(function (x) { return x.kurum_id === kurum.kurum_id; }) : [];
    E.innerHTML = '<h1>Program / teklif</h1><p class="kucuk">' + h(kurum ? kurum.ad : (d ? d.ad_soyad : '')) + '</p><form class="kart" id="f">' +
      '<label>Ürün</label>' + sec('urun_kodu', urunler[0] && urunler[0].kod, urunler.map(function (u) { return [u.kod, u.kod + ' · ' + u.ad + (sayi(u.fiyat_kdv_haric) ? ' · ' + para(u.fiyat_kdv_haric) : '')]; })) +
      '<div class="iki"><div><label>Başlangıç</label><input name="baslangic" type="date" value="' + bugun() + '"></div><div><label>Adet (G1 çocuk sayısı)</label><input name="adet" type="number" min="1" value="1"></div></div>' +
      '<label>Program adı (isteğe bağlı)</label><input name="ad" placeholder="ör. Satış Ekibi KT1 2027">' +
      (kurum ? '' : '<div class="iki"><div><label>Kardeş / ikinci atölye</label>' + sec('kardes', 'H', [['H', 'Hayır'], ['E', 'Evet']]) + '</div><div><label>Kulüp Ortaklığı velisi (G1)</label>' + sec('kulup_velisi', 'H', [['H', 'Hayır'], ['E', 'Evet']]) + '</div></div>') +
      '<div class="iki"><div><label>İndirim</label><select name="indirim_sec"><option value="otomatik">En avantajlı (otomatik)</option><option value="Yok">İndirim yok</option></select></div>' +
      '<div><label>Taksit sayısı</label><input name="taksit_sayisi" type="number" min="1" placeholder="ürünün varsayılanı"></div></div>' +
      '<label>Hedefler (3 kazanım)</label><textarea name="hedefler" placeholder="1. … 2. … 3. …"></textarea>' +
      (uyeler.length ? '<label>Katılımcılar</label>' + uyeler.map(function (u) { return '<div class="satir"><input type="checkbox" style="width:auto" name="uye" value="' + h(u.danisan_id) + '" checked><div class="ana">' + h(u.ad_soyad) + '</div>' + sec('rol_' + u.danisan_id, 'Takım üyesi', ['Lider', 'Takım üyesi', 'Katılımcı', 'Sponsor']) + '</div>'; }).join('') : '') +
      '<div id="onizleme" class="kart altin" style="margin-top:1rem;box-shadow:none;border:1px solid var(--cizgi)"></div>' +
      '<div class="dugmeler"><button type="submit" data-durum="Aktif">Programı başlat</button><button type="submit" class="ikincil" data-durum="Teklif">Teklif olarak kaydet</button></div></form>';
    var form = el('#f'), zaman;
    function veriAl() {
      var f = formVeri(form);
      f.danisan_id = d ? d.danisan_id : ''; f.kurum_id = kurum ? kurum.kurum_id : '';
      f.uyeler = hepsi('[name=uye]').filter(function (c) { return c.checked; }).map(function (c) { return { danisan_id: c.value, rol: el('[name="rol_' + c.value + '"]').value }; });
      return f;
    }
    async function onizle() {
      try {
        var p = await Api.cagir('fiyatOnizle', veriAl());
        if (!el('#onizleme')) return; // ekran değişti
        var isel = el('[name=indirim_sec]'), mevcut = isel.value;
        isel.innerHTML = '<option value="otomatik">En avantajlı (otomatik)</option>' + p.indirim_adaylari.map(function (a) { return '<option>' + h(a.tur) + '</option>'; }).join('') + '<option value="Yok">İndirim yok</option>';
        isel.value = Array.prototype.some.call(isel.options, function (o) { return o.value === mevcut; }) ? mevcut : 'otomatik';
        el('#onizleme').innerHTML = '<h3>' + h(p.urun.kod + ' · ' + p.urun.ad) + '</h3>' +
          '<table class="liste"><tr><td>Liste fiyatı (KDV hariç)</td><td class="para">' + para(p.liste_fiyati) + '</td></tr>' +
          (p.indirim ? '<tr><td>' + h(p.indirim.tur) + '<br><span class="kucuk">' + h(p.indirim.aciklama) + '</span></td><td class="para">− ' + para(p.indirim_tutari) + '</td></tr>' : '') +
          '<tr><td>Net (KDV hariç)</td><td class="para"><b>' + para(p.net_kdv_haric) + '</b></td></tr><tr><td>KDV</td><td class="para">' + para(p.kdv) + '</td></tr>' +
          (p.kurumsal ? '<tr><td>Stopaj (kurum keser)</td><td class="para">− ' + para(p.stopaj) + '</td></tr><tr><td>Tahsil edilecek</td><td class="para"><b>' + para(p.tahsil_edilecek) + '</b></td></tr>'
            : '<tr><td>Danışana gösterilen (KDV dahil)</td><td class="para"><b>' + para(p.kdv_dahil_gosterim) + '</b></td></tr>') +
          '<tr><td>Seans hakkı</td><td>' + h(p.seans_hakki) + '</td></tr><tr><td>Geçerlilik bitişi</td><td>' + h(p.gecerlilik_bitis ? tarih(p.gecerlilik_bitis) : 'Sabit takvim') + '</td></tr></table>' +
          '<h3 style="margin-top:.7rem">Ödeme planı</h3>' + p.taksitler.map(function (t) { return '<div class="satir"><span>' + t.taksit_no + '. ' + h(tarih(t.vade)) + '</span><span class="para">' + para(t.tahsil_edilecek) + '</span></div>'; }).join('') +
          p.uyarilar.map(function (w) { return '<div class="uyari">' + h(w) + '</div>'; }).join('');
      } catch (e) { if (el('#onizleme')) el('#onizleme').innerHTML = '<div class="uyari">' + h(e.message) + '</div>'; }
    }
    form.oninput = form.onchange = function (ev) { if (ev.target.name === 'hedefler' || ev.target.name === 'ad') return; clearTimeout(zaman); zaman = setTimeout(onizle, 350); };
    var durum = 'Aktif';
    hepsi('[data-durum]').forEach(function (b) { b.onclick = function () { durum = b.dataset.durum; }; });
    form.onsubmit = async function (ev) {
      ev.preventDefault(); clearTimeout(zaman);
      var f = veriAl(); f.durum = durum;
      try { await Api.cagir('programOlustur', f); bildir(durum === 'Teklif' ? 'Teklif kaydedildi.' : 'Program başladı, ödeme planı oluştu.'); location.hash = d ? '#/danisan/' + d.danisan_id : '#/kurum/' + kurum.kurum_id; }
      catch (e) { hata(e); }
    };
    onizle();
  };

  // ---------------- Seans ekranı ----------------
  var EVRE_VARSAYILAN = { 'Kimya': 'E1', 'Keşif': 'E2', 'Dönüşüm': 'E2', 'Ara değerlendirme': 'E6', 'Tamamlama': 'E6', 'Veli görüşmesi': 'E2', 'Takım': 'E2', 'Takip': 'E2' };
  function profilVarsayilan(d, p, s) {
    if (s.tur === 'Veli görüşmesi') return 'VL';
    if (d && d.alti18 === 'E') return 'SP';
    var u = p && p.urun_kodu;
    if (u === 'G1' || u === 'B1') return 'SP';
    if (u === 'KT1' || u === 'KW1' || u === 'KR2' || u === 'KR1' || s.tur === 'Takım') return 'TK';
    if (u === 'KY1') return 'YN';
    return 'YP';
  }

  EKRANLAR.seans = async function (id) {
    yukleniyor();
    await baslangicYukle(false);
    var r = await Api.hizli('oku', { sayfalar: ['Seanslar', 'Programlar', 'SeansNotlari', 'Eylemler', 'ProgramUyeleri', 'Katilim', 'Danisanlar'] }, tazele());
    var s = r.Seanslar.filter(function (x) { return x.seans_id === id; })[0];
    if (!s) { E.innerHTML = '<div class="kart">Seans bulunamadı.</div>'; return; }
    var p = r.Programlar.filter(function (x) { return x.program_id === s.program_id; })[0];
    var d = r.Danisanlar.filter(function (x) { return x.danisan_id === s.danisan_id; })[0];
    var not = r.SeansNotlari.filter(function (n) { return n.seans_id === id; })[0] || {};
    var uyeler = p ? r.ProgramUyeleri.filter(function (m) { return m.program_id === p.program_id; }) : [];
    var anahtar = 'notiself_taslak_' + id;
    var t = yerelOku(anahtar) || {
      profil: not.profil || profilVarsayilan(d, p, s), evre: not.evre || EVRE_VARSAYILAN[s.tur] || 'E2', gundem: not.gundem || '',
      sinyaller: not.sinyaller ? not.sinyaller.split(',') : [], yogunluk: not.yogunluk || 'Orta', imgeleme: not.imgeleme || 'Bilinmiyor',
      beden: not.beden_izni || 'Sorulmadı', kirmizi: not.kirmizi_bayrak || 'YOK', kb_adim: not.kb_adim || '',
      kullanilan: not.kullanilan_teknikler ? not.kullanilan_teknikler.split(',') : [], kisa_metin: not.kisa_metin || '', farkindaliklar: not.farkindaliklar || '',
      sesli: not.sesli_not_dosya_id || '', not_id: not.not_id || ''
    };
    function kaydetYerel() { yerelYaz(anahtar, t); }
    var baslik = d ? d.ad_soyad : (p ? p.ad : 'Seans');
    var kalan = p ? sayi(p.seans_hakki) - sayi(p.kullanilan) : null;

    function cipGrubu(ad, grup, coklu) {
      return '<div class="cipler">' + etiketler(grup).map(function (e) {
        var secili = coklu ? t.sinyaller.indexOf(e.kod) !== -1 : t[ad] === e.kod;
        return '<button type="button" class="cip' + (secili ? ' secili' : '') + '" data-cip="' + ad + '" data-kod="' + h(e.kod) + '" title="' + h(e.aciklama) + '">' + h(coklu ? e.etiket : e.kod) + '</button>';
      }).join('') + '</div>';
    }
    function basitCip(ad, secenekler) {
      return '<div class="cipler">' + secenekler.map(function (v) { return '<button type="button" class="cip' + (t[ad] === v ? ' secili' : '') + '" data-cip="' + ad + '" data-kod="' + h(v) + '">' + h(v) + '</button>'; }).join('') + '</div>';
    }

    function oneriCiz() {
      var o = Karar.oner(S.teknik, { profil: t.profil, evre: t.evre, gundem: t.gundem, sinyaller: t.sinyaller, yogunluk: t.yogunluk, imgeleme: t.imgeleme, beden: t.beden, kirmizi: t.kirmizi, adaylar: true });
      var html = o.uyarilar.map(function (w) { return '<div class="uyari">' + h(w) + '</div>'; }).join('');
      if (o.kirmizi) {
        var k = o.kirmizi;
        html += '<div class="kart kirmizi"><h2>' + h(k.kod) + ' · ' + h(k.durum) + '</h2><p class="kucuk">' + h(k.isaretler) + '</p>' +
          '<h3>Seansta hemen</h3><p>' + h(k.hemen) + '</p><h3>24 saat içinde</h3><p>' + h(k.saat24) + '</p><h3>Sistem kaydı</h3><p class="kucuk">' + h(k.kayit) + '</p>' +
          '<p>' + (S.teknik.acil || []).map(function (a) { return '<b><a href="tel:' + h(a.numara) + '">' + h(a.numara) + '</a></b> ' + h(a.aciklama); }).join('<br>') + '</p>' +
          '<details><summary>Yönlendirme konuşması (8 adım)</summary><ol>' + (S.teknik.yonlendirme || []).map(function (y) { return '<li>' + h(y) + '</li>'; }).join('') + '</ol></details>' +
          '<label>Atılan adım (kısa; ayrıntı yazmayın)</label><input id="kb-adim" value="' + h(t.kb_adim) + '"></div>';
      } else if (o.oneriler.length) {
        html += o.oneriler.map(function (x, i) {
          var tk = x.teknik, kul = t.kullanilan.indexOf(tk.kod) !== -1;
          return '<div class="kart oneri"><div class="satir" style="border:0;padding:0"><div class="ana"><b>' + (i + 1) + '. ' + h(tk.ad) + '</b><span class="kucuk">' + h(tk.kod) + ' · ' + h(tk.adim) + ' · ' + h(tk.sure) + ' dk · puan ' + Math.round(x.puan) + '</span></div>' +
            '<button type="button" class="cip' + (kul ? ' secili' : '') + '" data-kul="' + h(tk.kod) + '">' + (kul ? 'Kullanıldı ✓' : 'Kullandım') + '</button></div>' +
            '<div class="soru">' + h(tk.temel) + '</div><ul><li>' + h(tk.s1) + '</li><li>' + h(tk.s2) + '</li><li>' + h(tk.s3) + '</li></ul>' +
            '<details><summary>Akış ve tuzak</summary><p class="kucuk"><b>Ne zaman:</b> ' + h(tk.ne_zaman) + '</p><p class="kucuk"><b>Akış:</b> ' + h(tk.akis) + '</p><p class="kucuk"><b>Tuzak:</b> ' + h(tk.tuzak) + '</p></details></div>';
        }).join('');
      } else {
        html += '<div class="bos">Gündem ya da sinyal seçin; öneriler burada görünür.</div>';
      }
      el('#oneriler').innerHTML = html;
      el('#not-alan').hidden = !!o.kirmizi;
      hepsi('[data-kul]').forEach(function (b) { b.onclick = function () { var k = b.dataset.kul, i = t.kullanilan.indexOf(k); if (i === -1) t.kullanilan.push(k); else t.kullanilan.splice(i, 1); kaydetYerel(); oneriCiz(); }; });
      var kb = el('#kb-adim'); if (kb) kb.oninput = function () { t.kb_adim = kb.value; kaydetYerel(); };
      return o;
    }

    var eylemler = r.Eylemler.filter(function (e) { return e.seans_id === id; });
    E.innerHTML = '<h1>' + h(baslik) + '</h1><div class="kart"><span class="etiket">' + h(s.tur) + '</span> ' + durumEtiketi(s.durum) +
      '<p class="kucuk">' + h(tarih(s.tarih_saat, true)) + ' · ' + h(s.yontem) + (s.yer ? ' · ' + h(s.yer) : '') + (p ? '<br>' + h(p.urun_kodu) + ' · ' + h(p.ad) + ' · ' + kalan + ' seans kaldı' + (p.gecerlilik_bitis ? ' · bitiş ' + h(tarih(p.gecerlilik_bitis)) : '') : '') + '</p>' +
      '<div class="dugmeler">' + ['Yapıldı', 'Ertelendi', 'İptal ≥24 saat', 'Bildirimsiz iptal – sayılır'].map(function (x) { return '<button class="kucuk-d ' + (s.durum === x ? '' : 'ikincil') + '" data-sd="' + h(x) + '">' + h(x) + '</button>'; }).join('') + '</div>' +
      (d ? '<div class="dugmeler"><a class="dugme ikincil kucuk-d" href="#/danisan/' + h(d.danisan_id) + '">Danışan kartı</a></div>' : '') + '</div>' +
      (uyeler.length ? '<div class="kart"><h2>Yoklama</h2>' + uyeler.map(function (m) {
        var dd = r.Danisanlar.filter(function (x) { return x.danisan_id === m.danisan_id; })[0] || {};
        var k = r.Katilim.filter(function (x) { return x.seans_id === id && x.danisan_id === m.danisan_id; })[0];
        return '<div class="satir"><input type="checkbox" style="width:auto" data-kat="' + h(m.danisan_id) + '" data-katid="' + h(k ? k.katilim_id : '') + '"' + (!k || k.katildi === 'E' ? ' checked' : '') + '><div class="ana">' + h(dd.ad_soyad) + ' <span class="kucuk">' + h(m.rol) + '</span></div></div>';
      }).join('') + '<div class="dugmeler"><button class="ikincil kucuk-d" id="yoklama">Yoklamayı kaydet</button></div></div>' : '') +
      '<div class="kart"><h2>Etiketler</h2>' +
      '<label>Profil</label>' + cipGrubu('profil', 'Profil') + '<label>Evre</label>' + cipGrubu('evre', 'Evre') + '<label>Gündem</label>' + cipGrubu('gundem', 'Gündem') +
      '<details id="sin-det"><summary>Sinyal seç (en fazla 3): <span id="sin-ozet"></span></summary>' +
      '<input id="sin-ara" placeholder="Sinyal ara" style="margin:.3rem 0 .5rem"><div id="sinyaller">' + cipGrubu('sinyaller', 'Sinyal', true) + '</div></details>' +
      '<details><summary>Yoğunluk, imgeleme, beden izni</summary><label>Duygusal yoğunluk</label>' + basitCip('yogunluk', ['Düşük', 'Orta', 'Yüksek']) +
      '<label>İmgelemeye yatkın</label>' + basitCip('imgeleme', ['Evet', 'Hayır', 'Bilinmiyor']) + '<label>Beden çalışmasına izin</label>' + basitCip('beden', ['Evet', 'Hayır', 'Sorulmadı']) + '</details>' +
      '<label>Kırmızı bayrak</label><select id="kb">' + '<option value="YOK">Yok</option>' + (S.teknik.kirmizi_bayrak || []).map(function (k) { return '<option value="' + h(k.kod) + '"' + (t.kirmizi === k.kod ? ' selected' : '') + '>' + h(k.kod + ' – ' + k.durum) + '</option>'; }).join('') + '</select></div>' +
      '<h2>Öneriler</h2><div id="oneriler"></div>' +
      '<div class="kart" id="not-alan"><h2>Not</h2><label>Kısa not (telefon klavyesindeki mikrofonla dikte edebilirsiniz)</label><textarea id="kisa">' + h(t.kisa_metin) + '</textarea>' +
      '<label>Danışanın farkındalıkları</label><textarea id="fark" style="min-height:60px">' + h(t.farkindaliklar) + '</textarea>' +
      '<div class="dugmeler">' + (d ? '<button type="button" class="kayit" id="ses">● Sesli not kaydet</button>' : '') + '<span class="kucuk" id="ses-durum">' + (t.sesli ? 'Sesli not kaydedildi.' : '') + '</span></div></div>' +
      '<div class="kart"><h2>Eylemler</h2><div id="eylem-liste">' + (eylemler.length ? eylemler.map(eylemSatiri).join('') : '<div class="bos">Bu seansta eylem yok.</div>') + '</div>' +
      '<details><summary>+ Eylem ekle</summary><form id="ef"><label>Ne yapacak?</label><input name="ne" required>' +
      '<div class="iki"><div><label>Alan</label>' + sec('alan', t.profil === 'TK' ? 'Takım' : 'Profesyonel', ['Profesyonel', 'Kişisel', 'Takım']) + '</div><div><label>Bitiş</label><input name="bitis_tarihi" type="date"></div></div>' +
      '<div class="iki"><div><label>Önem (1-10)</label><input name="onem_1_10" type="number" min="1" max="10"></div><div><label>Neden?</label><input name="neden"></div></div>' +
      '<label>Eğer – o zaman planı</label><input name="eger_o_zaman" placeholder="Eğer … olursa, o zaman … yapacağım.">' +
      '<label>Olası engel</label><input name="engeller"><div class="dugmeler"><button type="submit">Eylemi ekle</button></div></form></details></div>' +
      '<div class="dugmeler yapiskan"><button id="kaydet">Notu kaydet</button>' + (d ? '<button class="wa" id="ozet">Özeti WhatsApp\'ta gönder</button>' : '') + '</div>';

    function sinyalOzet() {
      var adlar = t.sinyaller.map(function (k) { var e = etiketler('Sinyal').filter(function (x) { return x.kod === k; })[0]; return e ? e.etiket : k; });
      el('#sin-ozet').textContent = adlar.length ? adlar.join(' · ') : 'seçilmedi';
    }
    sinyalOzet();
    oneriCiz();
    hepsi('[data-cip]').forEach(function (b) {
      b.onclick = function () {
        var ad = b.dataset.cip, kod = b.dataset.kod;
        if (ad === 'sinyaller') {
          var i = t.sinyaller.indexOf(kod);
          if (i !== -1) t.sinyaller.splice(i, 1);
          else { if (t.sinyaller.length >= 3) { bildir('En fazla 3 sinyal.'); return; } t.sinyaller.push(kod); }
          b.classList.toggle('secili', t.sinyaller.indexOf(kod) !== -1);
          sinyalOzet();
          if (t.sinyaller.length === 3) el('#sin-det').open = false;
        } else {
          t[ad] = t[ad] === kod && ad === 'gundem' ? '' : kod;
          hepsi('[data-cip="' + ad + '"]').forEach(function (x) { x.classList.toggle('secili', t[ad] === x.dataset.kod); });
        }
        kaydetYerel(); oneriCiz();
      };
    });
    el('#sin-ara').oninput = function () { var q = this.value.toLocaleLowerCase('tr'); hepsi('#sinyaller .cip').forEach(function (c) { c.hidden = q && c.textContent.toLocaleLowerCase('tr').indexOf(q) === -1; }); };
    el('#kb').onchange = function () { t.kirmizi = this.value; kaydetYerel(); oneriCiz(); };
    el('#kisa').oninput = function () { t.kisa_metin = this.value; kaydetYerel(); };
    el('#fark').oninput = function () { t.farkindaliklar = this.value; kaydetYerel(); };
    hepsi('[data-sd]').forEach(function (b) {
      b.onclick = async function () {
        try { await Api.cagir('seansDurum', { seans_id: id, durum: b.dataset.sd }); s.durum = b.dataset.sd; bildir('Seans: ' + b.dataset.sd); hepsi('[data-sd]').forEach(function (x) { x.classList.toggle('ikincil', x !== b); }); }
        catch (e) { hata(e); }
      };
    });
    var yk = el('#yoklama'); if (yk) yk.onclick = async function () {
      try {
        for (var i = 0, cs = hepsi('[data-kat]'); i < cs.length; i++) {
          var c = cs[i], kay = { seans_id: id, danisan_id: c.dataset.kat, katildi: c.checked ? 'E' : 'H' };
          if (c.dataset.katid) kay.katilim_id = c.dataset.katid;
          var x = await Api.cagir('kaydet', { sayfa: 'Katilim', kayit: kay }); c.dataset.katid = x.katilim_id;
        }
        bildir('Yoklama kaydedildi.');
      } catch (e) { hata(e); }
    };
    el('#ef').onsubmit = async function (ev) {
      ev.preventDefault(); var f = formVeri(ev.target); f.seans_id = id; f.danisan_id = s.danisan_id; f.program_id = s.program_id;
      try { var e = await Api.cagir('eylemKaydet', { eylem: f }); eylemler.push(e); el('#eylem-liste').innerHTML = eylemler.map(eylemSatiri).join(''); eylemDugmeleri(); ev.target.reset(); bildir('Eylem eklendi.'); }
      catch (er) { hata(er); }
    };
    eylemDugmeleri();
    async function notuKaydet() {
      var o = Karar.oner(S.teknik, { profil: t.profil, evre: t.evre, gundem: t.gundem, sinyaller: t.sinyaller, yogunluk: t.yogunluk, imgeleme: t.imgeleme, beden: t.beden, kirmizi: t.kirmizi, adaylar: true });
      var n = await Api.cagir('notKaydet', { not: {
        not_id: t.not_id, seans_id: id, danisan_id: s.danisan_id, profil: t.profil, evre: t.evre, gundem: t.gundem, sinyaller: t.sinyaller.join(','),
        yogunluk: t.yogunluk, imgeleme: t.imgeleme, beden_izni: t.beden, onerilen_teknikler: o.oneriler.map(function (x) { return x.teknik.kod; }).join(','),
        kullanilan_teknikler: t.kullanilan.join(','), kisa_metin: t.kisa_metin, farkindaliklar: t.farkindaliklar, sesli_not_dosya_id: t.sesli,
        kirmizi_bayrak: t.kirmizi, kb_adim: t.kb_adim } });
      t.not_id = n.not_id; localStorage.removeItem(anahtar);
      return n;
    }
    el('#kaydet').onclick = async function () {
      var b = this; b.disabled = true;
      try { await notuKaydet(); bildir(t.kirmizi !== 'YOK' ? 'Protokol kaydı tutuldu (not yapay zekâya gitmez).' : 'Not kaydedildi.'); } catch (e) { hata(e); } finally { b.disabled = false; }
    };
    var oz = el('#ozet'); if (oz) oz.onclick = async function () { try { await notuKaydet(); } catch (e) { /* not kaydı başarısız olsa da mesaj hazırlanabilir */ } mesaj({ danisan_id: s.danisan_id, sablon: 'SEANS_OZETI', seans_id: id }); };

    // Sesli not
    var ses = el('#ses'), kayit = null, parcalar = [];
    if (ses) ses.onclick = async function () {
      if (kayit && kayit.state === 'recording') { kayit.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { bildir('Bu tarayıcı ses kaydını desteklemiyor; klavyedeki dikteyi kullanın.'); return; }
      try {
        var akis = await navigator.mediaDevices.getUserMedia({ audio: true });
        var tur = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');
        kayit = new MediaRecorder(akis, tur ? { mimeType: tur } : undefined); parcalar = [];
        kayit.ondataavailable = function (e) { if (e.data.size) parcalar.push(e.data); };
        kayit.onstop = function () {
          akis.getTracks().forEach(function (tr) { tr.stop(); });
          ses.classList.remove('aktif'); ses.textContent = '● Sesli not kaydet';
          var blob = new Blob(parcalar, { type: kayit.mimeType || 'audio/webm' });
          var fr = new FileReader();
          fr.onload = async function () {
            el('#ses-durum').textContent = 'Yükleniyor…';
            try {
              var r2 = await Api.cagir('sesliNotYukle', { danisan_id: s.danisan_id, seans_id: id, mime: blob.type, base64: String(fr.result).split(',')[1] });
              t.sesli = r2.dosya_id; kaydetYerel(); el('#ses-durum').textContent = 'Sesli not Drive\'a kaydedildi. Notu kaydetmeyi unutmayın.';
            } catch (e) { el('#ses-durum').textContent = ''; hata(e); }
          };
          fr.readAsDataURL(blob);
        };
        kayit.start(); ses.classList.add('aktif'); ses.textContent = '■ Kaydı durdur';
      } catch (e) { hata(new Error('Mikrofon izni verilmedi.')); }
    };
  };

  // ---------------- Ödemeler ----------------
  EKRANLAR.odemeler = async function (_, q) {
    yukleniyor();
    var r = await Api.hizli('oku', OKU.odemeler, tazele());
    var prog = {}, ad = {};
    r.Programlar.forEach(function (p) { prog[p.program_id] = p; });
    r.Danisanlar.forEach(function (d) { ad[d.danisan_id] = d.ad_soyad; });
    r.Kurumlar.forEach(function (k) { ad[k.kurum_id] = k.ad; });
    var filtre = q.durum || 'Açık';
    var ay = bugun().slice(0, 7);
    var tahsil = 0, bekleyen = 0, geciken = 0;
    r.Odemeler.forEach(function (o) {
      if (o.durum === 'Ödendi' && String(o.tahsil_tarihi).slice(0, 7) === ay) tahsil += sayi(o.tahsil_tutari || o.tahsil_edilecek);
      if (o.durum === 'Bekliyor') bekleyen += sayi(o.tahsil_edilecek);
      if (o.durum === 'Gecikti') geciken += sayi(o.tahsil_edilecek);
    });
    var liste = r.Odemeler.filter(function (o) { return filtre === 'Tümü' || (filtre === 'Açık' ? o.durum !== 'Ödendi' : o.durum === filtre); })
      .sort(function (a, b) { return a.vade < b.vade ? -1 : 1; });
    E.innerHTML = '<h1>Ödemeler</h1><div class="ozet"><div class="kart"><div class="sayi para" style="font-size:1.1rem">' + para(tahsil) + '</div><div class="kucuk">bu ay tahsil</div></div>' +
      '<div class="kart"><div class="sayi para" style="font-size:1.1rem">' + para(bekleyen) + '</div><div class="kucuk">bekleyen</div></div>' +
      '<div class="kart"><div class="sayi para" style="font-size:1.1rem;color:var(--kirmizi)">' + para(geciken) + '</div><div class="kucuk">geciken</div></div></div>' +
      '<div class="kart"><div class="cipler">' + ['Açık', 'Gecikti', 'Ödendi', 'Tümü'].map(function (d) { return '<a class="cip' + (d === filtre ? ' secili' : '') + '" style="text-decoration:none" href="#/odemeler?durum=' + d + '">' + d + '</a>'; }).join('') + '</div>' +
      (liste.length ? liste.map(function (o) {
        var p = prog[o.program_id] || {};
        var f = gunFark(bugun(), o.vade), ne = o.durum === 'Ödendi' ? 'ödendi ' + tarih(o.tahsil_tarihi || o.vade) : (f < 0 ? (-f) + ' gün gecikti' : f === 0 ? 'vade bugün' : 'vade ' + tarih(o.vade));
        return '<div class="odeme-satir"><div class="od-ust"><b>' + h(ad[p.danisan_id] || ad[p.kurum_id] || '') + '</b><span class="para">' + para(o.tahsil_edilecek) + '</span></div>' +
          '<div class="od-alt"><span class="kucuk">' + h(p.urun_kodu) + ', ' + h(o.taksit_no) + '. taksit, ' + h(ne) + (o.esmm_no ? ', e-SMM ' + h(o.esmm_no) : '') + '</span>' + durumEtiketi(o.durum) + '</div>' +
          (o.durum !== 'Ödendi' ? '<div class="od-dugme">' + (p.danisan_id ? '<button class="kucuk-d wa" data-owa="' + h(o.odeme_id) + '" data-d="' + h(p.danisan_id) + '">Hatırlat</button>' : '') + '<button class="kucuk-d" data-od="' + h(o.odeme_id) + '">Ödendi olarak işaretle</button></div>' : '') + '</div>';
      }).join('') : '<div class="bos">Kayıt yok.</div>') + '</div><p class="kucuk">e-SMM GİB portalında kesilir; numarası "Ödendi" işaretlenirken girilir.</p>';
    odemeDugmeleri();
    hepsi('[data-owa]').forEach(function (b) { b.onclick = function () { mesaj({ danisan_id: b.dataset.d, sablon: 'ODEME_HATIRLATMA', odeme_id: b.dataset.owa }); }; });
  };

  // ---------------- Teknikler ----------------
  EKRANLAR.teknikler = async function () {
    if (!S.teknik) { yukleniyor(); await baslangicYukle(false); }
    var gundemler = etiketler('Gündem');
    var secGundem = '';
    E.innerHTML = '<h1>Teknik kütüphanesi</h1><div class="kart"><input id="ta" placeholder="Teknik, soru ya da durum ara">' +
      '<div class="cipler" style="margin-top:.6rem"><button class="cip secili" data-g="">Tümü</button>' + gundemler.map(function (g) { return '<button class="cip" data-g="' + h(g.kod) + '">' + h(g.etiket.split(' – ')[1] || g.kod) + '</button>'; }).join('') + '</div></div><div class="kart teknik-liste" id="tl"></div>';
    function ciz() {
      var q = el('#ta').value.toLocaleLowerCase('tr');
      var l = S.teknik.teknikler.filter(function (t) {
        return t.durum !== 'Reddedildi' && (!secGundem || String(t.gundem).indexOf(secGundem) !== -1) &&
          (!q || (t.kod + ' ' + t.ad + ' ' + t.ne_zaman + ' ' + t.temel + ' ' + t.s1 + ' ' + t.s2 + ' ' + t.s3).toLocaleLowerCase('tr').indexOf(q) !== -1);
      });
      el('#tl').innerHTML = l.map(function (t) {
        return '<details class="teknik"><summary>' + h(t.kod) + ' · ' + h(t.ad) + ' <span class="kucuk">(' + h(t.adim) + ', ' + h(t.sure) + ' dk' + (t.kaynak_dosya.indexOf('Yeni') === 0 ? ', yeni' : '') + ')</span></summary>' +
          '<p class="kucuk"><b>Ne zaman:</b> ' + h(t.ne_zaman) + '</p><p class="kucuk"><b>Amaç:</b> ' + h(t.amac) + '</p><p class="kucuk"><b>Akış:</b> ' + h(t.akis) + '</p>' +
          '<div class="soru" style="font-family:Montserrat;color:var(--lacivert)">' + h(t.temel) + '</div><ul><li>' + h(t.s1) + '</li><li>' + h(t.s2) + '</li><li>' + h(t.s3) + '</li></ul>' +
          '<p class="kucuk"><b>Tuzak:</b> ' + h(t.tuzak) + '</p><p class="kucuk">Derinlik ' + h(t.derinlik) + ' · 18 yaş altı: ' + h(t.alti18) + ' · Takım: ' + h(t.takim) + '</p><p class="kucuk">' + h(t.kanit) + '</p></details>';
      }).join('') || '<div class="bos">Sonuç yok.</div>';
    }
    el('#ta').oninput = ciz;
    hepsi('[data-g]').forEach(function (b) { b.onclick = function () { secGundem = b.dataset.g; hepsi('[data-g]').forEach(function (x) { x.classList.toggle('secili', x === b); }); ciz(); }; });
    ciz();
  };

  // ---------------- Ayarlar ----------------
  EKRANLAR.ayarlar = function () {
    var t = S.teknik || yerelOku('notiself_teknik');
    E.innerHTML = '<h1>Ayarlar</h1>' +
      '<div class="kart"><h2>Teknik kütüphanesi</h2><p class="kucuk">' + (t ? t.teknikler.length + ' teknik · son okuma ' + h(t.okunma) : 'Yüklenmedi') + '</p>' +
      '<div class="dugmeler"><button class="ikincil" id="yenile">Teknikleri ve ayarları yenile</button></div></div>' +
      '<div class="kart"><h2>Oturum</h2><p class="kucuk">' + h(localStorage.getItem('notiself_eposta') || '') + '</p><div class="dugmeler"><button class="ikincil" id="cikis">Çıkış yap</button></div></div>' +
      '<div class="kart"><details><summary>Gelişmiş: uygulama adresi</summary><label>Apps Script /exec adresi</label><input id="url" value="' + h(Api.apiUrl()) + '">' +
      '<div class="dugmeler"><button id="url-k">Adresi kaydet</button></div></details></div>' +
      '<p class="kucuk">NOTISELF Koç Kokpiti · ön yüz ' + SURUM_ON + ' · Fark Et. Yönet. Dönüştür.</p>';
    el('#url-k').onclick = function () { localStorage.setItem('notiself_api', Api.temizUrl(el('#url').value)); bildir('Adres kaydedildi.'); };
    el('#yenile').onclick = async function () { try { await baslangicYukle(true); bildir('Güncellendi.'); EKRANLAR.ayarlar(); } catch (e) { hata(e); } };
    el('#cikis').onclick = async function () { try { await Api.cagir('cikis'); } catch (e) { /* yine de çık */ } Api.cikis(); localStorage.removeItem('notiself_rol'); location.hash = '#/giris'; };
  };

  // ---------------- portal.js ile paylaşılanlar ----------------
  window.NS = { E: E, EKRANLAR: EKRANLAR, h: h, el: el, hepsi: hepsi, bildir: bildir, hata: hata, yukleniyor: yukleniyor, tarih: tarih, para: para, sayi: sayi,
    durumEtiketi: durumEtiketi, formVeri: formVeri, tazele: tazele, patika: patika, GUN_TAM: GUN_TAM, AY_TAM: AY_TAM, tarihNesne: tarihNesne, saat: saat, gunFark: gunFark,
    bugun: bugun, yanitGorunum: yanitGorunum, rol: rol };

  // ---------------- başlat ----------------
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  baglanti();
  Api.uyandir();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) Api.uyandir(); });
  setTimeout(yonlendir, 0); // portal.js ekranlarını kaydetsin diye bir tur beklenir
})();
