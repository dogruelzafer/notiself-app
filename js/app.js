/* global qrcode */
/* NOTISELF Koç Kokpiti ve danışan alanı — Aşama 7.2 */
(function () {
  'use strict';
  var E = document.getElementById('ekran');
  var S = { urunler: [], ayar: {}, sablonlar: [], teknik: null };
  var SURUM_ON = '1.6';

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
  // İlerleme halkası (SVG). oran 0-1; ic: halkanın içindeki HTML
  function halka(oran, boyut, kalinlik, ic, o) {
    o = o || {}; boyut = boyut || 64; kalinlik = kalinlik || 6;
    var r = (boyut - kalinlik) / 2, c = 2 * Math.PI * r, d = Math.max(0, Math.min(1, oran || 0));
    return '<span class="halka" style="width:' + boyut + 'px;height:' + boyut + 'px" role="img" aria-label="' + h(o.etiket || ('yüzde ' + Math.round(d * 100))) + '">' +
      '<svg viewBox="0 0 ' + boyut + ' ' + boyut + '" width="' + boyut + '" height="' + boyut + '"><circle cx="' + boyut / 2 + '" cy="' + boyut / 2 + '" r="' + r + '" fill="none" stroke="' + (o.iz || '#EEF1F7') + '" stroke-width="' + kalinlik + '"/>' +
      (d > 0 ? '<circle cx="' + boyut / 2 + '" cy="' + boyut / 2 + '" r="' + r + '" fill="none" stroke="' + (o.renk || '#BA8323') + '" stroke-width="' + kalinlik + '" stroke-linecap="round" stroke-dasharray="' + (c * d).toFixed(1) + ' ' + c.toFixed(1) + '"/>' : '') +
      '</svg><span class="ic">' + (ic || '') + '</span></span>';
  }
  var IK = {
    kisi: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3.4"/><path d="M3.5 19.5c.8-3.6 3.3-5.6 6.5-5.6 1.4 0 2.6.4 3.6 1M18 14v6M15 17h6"/></svg>',
    mesaj: '<svg viewBox="0 0 24 24"><path d="M4.5 18.5l1.2-3.6A7.5 7.5 0 1 1 9 18.6z"/></svg>',
    grafik: '<svg viewBox="0 0 24 24"><path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/></svg>',
    kitap: '<svg viewBox="0 0 24 24"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
    takvim: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    arama: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    arti: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    dosya: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></svg>',
    kalem: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>',
    tel: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/></svg>',
    para: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 14.5h4"/></svg>',
    onay: '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    pusula: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>'
  };
  var AVATAR_RENK = ['lac', 'mav', 'gri', ''];
  function avatarSinif(ad) { var t = 0; String(ad || '').split('').forEach(function (c) { t += c.charCodeAt(0); }); return AVATAR_RENK[t % AVATAR_RENK.length]; }
  function selam() { var s = new Date().getHours(); return s < 12 ? 'Günaydın' : s < 18 ? 'İyi günler' : 'İyi akşamlar'; }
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
    var r = { 'Aktif': 'yesil', 'Ödendi': 'yesil', 'Yapıldı': 'yesil', 'Tamamlandı': 'yesil', 'Gecikti': 'kirmizi', 'Süresi doldu': 'kirmizi', 'Bildirimsiz iptal – sayılır': 'kirmizi', 'Teklif': 'altin', 'Aday': 'altin', 'Dondurulmuş': 'altin', 'İade bekliyor': 'altin', 'Bildirildi': 'altin' }[d] || '';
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
    var eski = !t || !t.rehber || (Date.now() - (t._alindi || 0)) > 86400000;
    if (!t || zorla || (eski && navigator.onLine)) {
      try { t = await Api.cagir('teknikVerisi', { yenile: !!zorla }); t._alindi = Date.now(); yerelYaz('notiself_teknik', t); }
      catch (e) { if (!t) throw e; }
    }
    S.teknik = t;
  }
  function teknikBul(kod) { return (S.teknik && S.teknik.teknikler || []).filter(function (t) { return t.kod === kod; })[0]; }
  function etiketler(grup) { return (S.teknik && S.teknik.etiketler || []).filter(function (e) { return e.grup === grup; }); }
  function ilkCumle(x) { x = String(x || ''); var m = x.match(/^[^.;!?]+[.;!?]?/); return m ? m[0].replace(/[;]$/, '.') : x; }
  // Seansta kullanılacak kısa kart: ana soru açık, devam soruları ve dikkat tek dokunuşla
  function teknikKarti(tk, o) {
    o = o || {};
    if (!tk) return '';
    var akis = String(tk.akis || '').split(/\s*(?:→|->)\s*/).filter(Boolean);
    return '<div class="tk' + (o.vurgu ? ' vurgu' : '') + '" data-tk="' + h(tk.kod) + '">' +
      '<div class="tk-bas"><div class="ana"><b>' + (o.sira ? o.sira + '. ' : '') + h(tk.ad) + '</b><span class="kucuk">' + h(tk.kod) + (tk.sure ? ' · ' + h(tk.sure) + ' dk' : '') + (o.not ? ' · ' + h(o.not) : '') + '</span></div>' +
      (o.kul !== undefined ? '<button type="button" class="cip' + (o.kul ? ' secili' : '') + '" data-kul="' + h(tk.kod) + '">' + (o.kul ? 'Kullanıldı ✓' : 'Kullandım') + '</button>' : '') + '</div>' +
      '<p class="tk-sor">' + h(tk.temel) + '</p>' +
      '<details class="tk-dev"><summary>Devam soruları</summary><ol class="tk-sorular">' + [tk.s1, tk.s2, tk.s3].filter(Boolean).map(function (q) { return '<li>' + h(q) + '</li>'; }).join('') + '</ol>' +
      (akis.length > 1 ? '<div class="tk-akis">' + akis.map(function (a) { return '<span>' + h(a) + '</span>'; }).join('') + '</div>' : (tk.akis ? '<p class="kucuk">' + h(tk.akis) + '</p>' : '')) +
      (tk.tuzak ? '<p class="tk-dikkat"><b>Dikkat:</b> ' + h(ilkCumle(tk.tuzak)) + '</p>' : '') +
      (o.ayrinti ? '<details class="tk-ayr"><summary>Ne zaman, amaç, kaynak</summary><p class="kucuk"><b>Ne zaman:</b> ' + h(tk.ne_zaman) + '</p><p class="kucuk"><b>Amaç:</b> ' + h(tk.amac) + '</p>' +
        (tk.tuzak && ilkCumle(tk.tuzak) !== tk.tuzak ? '<p class="kucuk"><b>Tuzak (tam):</b> ' + h(tk.tuzak) + '</p>' : '') +
        '<p class="kucuk">Derinlik ' + h(tk.derinlik) + ' · 18 yaş altı: ' + h(tk.alti18) + ' · Takım: ' + h(tk.takim) + '</p><p class="kucuk">' + h(tk.kanit) + '</p></details>' : '') +
      '</details></div>';
  }
  function teknikAra(q, sinir) {
    q = String(q || '').trim().toLocaleLowerCase('tr');
    if (!q) return [];
    return (S.teknik && S.teknik.teknikler || []).filter(function (t) {
      return t.durum !== 'Reddedildi' && (t.kod + ' ' + t.ad + ' ' + t.ne_zaman + ' ' + t.amac + ' ' + t.temel + ' ' + t.s1 + ' ' + t.s2 + ' ' + t.s3 + ' ' + t.gundem).toLocaleLowerCase('tr').indexOf(q) !== -1;
    }).slice(0, sinir || 8);
  }

  // Belgeyi Drive paylaşımı olmadan indirir (danışan, veli, kurum ve koç için ortak)
  async function belgeAc(id) { return dosyaIndir('belgeIndir', { belge_id: id }); }
  async function dosyaIndir(islem, veri) {
    try {
      var r = await Api.cagir(islem, veri);
      var b = atob(r.veri), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([u], { type: r.mime })), a = document.createElement('a');
      a.href = url; a.download = r.ad; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    } catch (e) { hata(e); }
  }

  // ---------------- grafikler (SVG, kütüphanesiz) ----------------
  var SERI = { 'Ön': '#6F9AE6', 'Ara': '#BA8323', 'Son': '#3C5FB0' }; // doğrulanmış palet (renk körlüğü ayrımı ΔE ≥ 18)
  var TEK_RENK = '#3C5FB0';
  var OLCEK_MAX = { 'Ebeveyn Gözlem': 5, 'SAS-2': 20 }; // diğer araçlar 0-10
  var OLCEK_ARALIK = { 'Ebeveyn Gözlem': '1-5', 'SAS-2': '5-20, yüksek puan daha fazla kaygı' };
  var FORM_KISA = { YC: 'Yaşam Çarkı', YCS: 'Sporcu Yaşam Çarkı', EG: 'Ebeveyn gözlem', AG: 'Antrenör gözlemi', SAS2: 'SAS-2', MG10: 'Mental Gelişim Envanteri', MG13: 'Mental Gelişim Envanteri', MR: 'Mental Reyting' };
  function kisaPara(v) { v = Math.round(v); return Math.abs(v) >= 1000 ? (Math.round(v / 100) / 10).toString().replace('.', ',') + ' B' : String(v); }
  function temizAdim(mx) { if (mx <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(mx))), r = mx / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p / (r <= 1 ? 4 : 2) ; }
  // Dikey çubuk: tek seri. v: [{etiket, deger, ipucu}]
  function sutunGrafik(v, o) {
    o = o || {};
    var W = 340, H = o.yukseklik || 170, sol = 40, alt = 22, ust = 16, gen = W - sol - 6, yuk = H - alt - ust;
    var mx = Math.max.apply(null, v.map(function (x) { return x.deger; }).concat([0])), mn = Math.min.apply(null, v.map(function (x) { return x.deger; }).concat([0]));
    var adim = temizAdim(mx - mn || 1), tepe = Math.ceil(mx / adim) * adim || adim, dip = Math.floor(mn / adim) * adim;
    var y = function (d) { return ust + yuk - (d - dip) / (tepe - dip) * yuk; };
    var bant = gen / v.length, kal = Math.min(24, bant * 0.6), svg = '';
    for (var t = dip; t <= tepe + 1e-9; t += adim) svg += '<line x1="' + sol + '" x2="' + (W - 6) + '" y1="' + y(t) + '" y2="' + y(t) + '" class="g-izgara"/><text x="' + (sol - 6) + '" y="' + (y(t) + 3.5) + '" class="g-eksen" text-anchor="end">' + (o.para ? kisaPara(t) : Math.round(t)) + '</text>';
    var enb = v.reduce(function (b, x, i) { return x.deger > v[b].deger ? i : b; }, 0);
    v.forEach(function (x, i) {
      var cx = sol + bant * i + bant / 2, y0 = y(0), y1 = y(x.deger), h0 = Math.abs(y1 - y0), r = Math.min(4, h0);
      var ust1 = Math.min(y0, y1), neg = x.deger < 0;
      var yol = h0 < 0.5 ? '' : neg ? 'M' + (cx - kal / 2) + ',' + y0 + 'h' + kal + 'v' + (h0 - r) + 'q0,' + r + ' -' + r + ',' + r + 'h-' + (kal - 2 * r) + 'q-' + r + ',0 -' + r + ',-' + r + 'z'
        : 'M' + (cx - kal / 2) + ',' + y0 + 'v-' + (h0 - r) + 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (kal - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'v' + (h0 - r) + 'z';
      svg += '<g class="g-mark" tabindex="0" data-ipucu="' + h(x.ipucu || (x.etiket + ': ' + x.deger)) + '"><rect x="' + (cx - bant / 2) + '" y="' + ust + '" width="' + bant + '" height="' + yuk + '" fill="transparent"/>' + (yol ? '<path d="' + yol + '" fill="' + (o.renk || TEK_RENK) + '"/>' : '') + '</g>';
      if (i % (o.etiketAralik || 1) === 0 || i === v.length - 1) svg += '<text x="' + cx + '" y="' + (H - 6) + '" class="g-eksen" text-anchor="middle">' + h(x.etiket) + '</text>';
      if ((i === v.length - 1 || i === enb) && x.deger) svg += '<text x="' + cx + '" y="' + (neg ? y1 + 12 : ust1 - 4) + '" class="g-deger" text-anchor="middle">' + (o.para ? kisaPara(x.deger) : x.deger) + '</text>';
    });
    return '<div class="grafik"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(o.baslik || '') + '">' + svg + '</svg><div class="g-ipucu" hidden></div></div>';
  }
  // Yatay çubuk: tek seri, etiket solda, değer uçta
  function yatayGrafik(v, o) {
    o = o || {}; var mx = Math.max.apply(null, v.map(function (x) { return x.deger; }).concat([1]));
    return '<div class="yatay">' + v.map(function (x) {
      return '<div class="y-satir g-mark" tabindex="0" data-ipucu="' + h(x.ipucu || x.etiket) + '"><span class="y-ad">' + h(x.etiket) + '</span><span class="y-iz"><i style="width:' + Math.max(1, x.deger / mx * 100) + '%;background:' + (o.renk || TEK_RENK) + '"></i></span><span class="y-deger">' + (o.para ? para(x.deger) : x.deger) + '</span></div>';
    }).join('') + '</div>';
  }
  // Radar (Yaşam Çarkı): 0-10, en çok 3 seri
  function radarGrafik(alanlar, seriler, o) {
    o = o || {}; var W = 340, H = 300, cx = W / 2, cy = 150, R = 105, n = alanlar.length, svg = '', MX = o.max || 10;
    var nokta = function (i, d) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, rr = R * Math.max(0, Math.min(MX * 1.2, d)) / MX; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
    [MX / 2, MX].forEach(function (d) { svg += '<polygon class="g-izgara" fill="none" points="' + alanlar.map(function (_, i) { return nokta(i, d).join(','); }).join(' ') + '"/>'; });
    alanlar.forEach(function (al, i) {
      var p = nokta(i, MX), e = nokta(i, MX * 1.16), anc = Math.abs(e[0] - cx) < 8 ? 'middle' : e[0] > cx ? 'start' : 'end';
      svg += '<line class="g-izgara" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/><text class="g-eksen" x="' + e[0] + '" y="' + (e[1] + 3) + '" text-anchor="' + anc + '">' + h(al.length > 16 ? al.slice(0, 15) + '…' : al) + '</text>';
    });
    seriler.forEach(function (sr) {
      var pts = sr.degerler.map(function (d, i) { return nokta(i, d === null ? 0 : d).join(','); }).join(' ');
      svg += '<polygon points="' + pts + '" fill="' + sr.renk + '" fill-opacity="0.1" stroke="' + sr.renk + '" stroke-width="2" stroke-linejoin="round"/>';
      sr.degerler.forEach(function (d, i) { if (d === null) return; var p = nokta(i, d); svg += '<g class="g-mark" tabindex="0" data-ipucu="' + h(sr.ad + ' · ' + alanlar[i] + ': ' + d) + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="transparent"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + sr.renk + '" stroke="#fff" stroke-width="2"/></g>'; });
    });
    var lejant = seriler.length > 1 ? '<div class="g-lejant">' + seriler.map(function (sr) { return '<span><i style="background:' + sr.renk + '"></i>' + h(sr.ad) + '</span>'; }).join('') + '</div>' : '';
    return '<div class="grafik">' + lejant + '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(o.baslik || 'Radar grafik') + '">' + svg + '</svg><div class="g-ipucu" hidden></div></div>';
  }
  // Gruplu yatay çubuk: alan başına Ön/Son (kurum raporu)
  function grupluGrafik(satirlar, seriAdlari, mx) {
    mx = mx || 10;
    var lejant = '<div class="g-lejant">' + seriAdlari.map(function (a) { return '<span><i style="background:' + SERI[a] + '"></i>' + h(a) + '</span>'; }).join('') + '</div>';
    return '<div class="grafik">' + lejant + '<div class="yatay">' + satirlar.map(function (r) {
      return '<div class="y-grup"><span class="y-ad">' + h(r.alan) + '</span>' + seriAdlari.map(function (a) {
        var d = r[a]; return '<div class="y-satir g-mark" tabindex="0" data-ipucu="' + h(r.alan + ' · ' + a + ': ' + (d === null || d === undefined ? '—' : d)) + '"><span class="y-iz"><i style="width:' + (d ? d / mx * 100 : 0) + '%;background:' + SERI[a] + '"></i></span><span class="y-deger">' + (d === null || d === undefined ? '—' : d) + '</span></div>';
      }).join('') + '</div>';
    }).join('') + '</div></div>';
  }
  function grafikIpucuBagla(kap) {
    hepsi((kap || '') + ' .grafik, ' + (kap || '') + ' .yatay').forEach(function (g) {
      var ip = g.querySelector('.g-ipucu') || g.parentNode.querySelector('.g-ipucu');
      if (!ip) { ip = document.createElement('div'); ip.className = 'g-ipucu'; ip.hidden = true; g.appendChild(ip); }
      g.querySelectorAll('.g-mark').forEach(function (m) {
        var goster = function (ev) { ip.textContent = m.getAttribute('data-ipucu'); ip.hidden = false; var gr = g.getBoundingClientRect(), mr = m.getBoundingClientRect(); ip.style.left = Math.max(4, Math.min(gr.width - 150, mr.left - gr.left + mr.width / 2 - 75)) + 'px'; ip.style.top = Math.max(0, mr.top - gr.top - 34) + 'px'; m.classList.add('aktif'); };
        var gizle = function () { ip.hidden = true; m.classList.remove('aktif'); };
        m.addEventListener('pointerenter', goster); m.addEventListener('focus', goster); m.addEventListener('pointerleave', gizle); m.addEventListener('blur', gizle);
        m.addEventListener('click', goster);
      });
    });
  }
  // Ölçümler: araç başına grafik (≥3 alan radar, aksi halde gruplu çubuk) + tablo
  function olcumKarti(olcumler) {
    if (!olcumler.length) return '';
    var araclar = {};
    olcumler.forEach(function (o) { var a = araclar[o.arac] = araclar[o.arac] || { alanlar: [], v: {} }; if (a.alanlar.indexOf(o.alan) === -1) a.alanlar.push(o.alan); (a.v[o.asama] = a.v[o.asama] || {})[o.alan] = sayi(o.puan); });
    return '<div class="kart"><h2>Ölçümler</h2>' + Object.keys(araclar).map(function (ad) {
      var a = araclar[ad], asamalar = ['Ön', 'Ara', 'Son'].filter(function (x) { return a.v[x]; });
      var seriler = asamalar.map(function (x) { return { ad: x, renk: SERI[x], degerler: a.alanlar.map(function (al) { return a.v[x][al] === undefined ? null : a.v[x][al]; }) }; });
      var mx = OLCEK_MAX[ad] || 10;
      var g = a.alanlar.length >= 3 ? radarGrafik(a.alanlar, seriler, { baslik: ad, max: mx }) : grupluGrafik(a.alanlar.map(function (al) { var r = { alan: al }; asamalar.forEach(function (x) { r[x] = a.v[x][al]; }); return r; }), asamalar, mx);
      return '<h3>' + h(ad) + ' <span class="kucuk">(' + h(OLCEK_ARALIK[ad] || '0-10') + ')</span></h3>' + g + '<details><summary>Tablo</summary><table class="liste"><tr><th>Alan</th>' + asamalar.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' +
        a.alanlar.map(function (al) { return '<tr><td>' + h(al) + '</td>' + asamalar.map(function (x) { return '<td>' + (a.v[x][al] === undefined ? '—' : a.v[x][al]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></details>';
    }).join('') + '</div>';
  }

  // ---------------- yapay zekâ ----------------
  async function yzDurumAl() {
    if (S.yz && Date.now() - S.yz._t < 300000) return S.yz;
    try { var y = await Api.cagir('yzDurum', {}); y._t = Date.now(); S.yz = y; } catch (e) { S.yz = { hazir: false, eksik: [e.message || 'erişilemedi'], _t: Date.now() }; }
    return S.yz;
  }
  // ---------------- ortak: takvim dosyası, QR, alt sayfa ----------------
  function icsIndir(baslik, bas, dk, yer, aciklama) {
    var gun = String(bas).length <= 10, t = function (x) { return x.replace(/[-:]/g, ''); };
    var bitis;
    if (gun) { var d0 = new Date(bas + 'T00:00:00Z'); d0.setUTCDate(d0.getUTCDate() + 1); bitis = d0.toISOString().slice(0, 10); }
    else { var d1 = new Date(String(bas).slice(0, 16) + ':00+03:00'); d1 = new Date(d1.getTime() + (Number(dk) || 60) * 60000); bitis = new Date(d1.getTime() + 3 * 3600000).toISOString().slice(0, 16); }
    var esc = function (x) { return String(x || '').replace(/[\\,;]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); };
    var satir = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NOTISELF//TR', 'BEGIN:VEVENT', 'UID:' + Date.now() + '@notiself', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      gun ? 'DTSTART;VALUE=DATE:' + t(bas) : 'DTSTART;TZID=Europe/Istanbul:' + t(String(bas).slice(0, 16)) + '00', gun ? 'DTEND;VALUE=DATE:' + t(bitis) : 'DTEND;TZID=Europe/Istanbul:' + t(bitis) + '00',
      'SUMMARY:' + esc(baslik), yer ? 'LOCATION:' + esc(yer) : '', aciklama ? 'DESCRIPTION:' + esc(aciklama) : '', 'BEGIN:VALARM', 'TRIGGER:-PT' + (gun ? '540M' : '60M'), 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(baslik), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(String).join('\r\n');
    var url = URL.createObjectURL(new Blob([satir], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = url; a.download = 'notiself.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function qrSvg(metin) {
    if (typeof qrcode === 'undefined') return '';
    var q = qrcode(0, 'M'); q.addData(metin); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }
  function altSayfa(icerik) {
    var o = document.getElementById('alt-sayfa'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'alt-sayfa'; o.className = 'alt-sayfa'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.innerHTML = '<div class="alt-sayfa-ic">' + icerik + '</div>';
    document.body.appendChild(o); document.documentElement.classList.add('sayfa-kilit');
    o.addEventListener('click', function (e) { if (e.target === o) altSayfaKapat(); });
    return o.querySelector('.alt-sayfa-ic');
  }
  function altSayfaKapat() { var o = document.getElementById('alt-sayfa'); if (o) o.remove(); document.documentElement.classList.remove('sayfa-kilit'); }
  function kopyala(t, mesajM) { try { navigator.clipboard.writeText(t).then(function () { bildir(mesajM || 'Kopyalandı.'); }, function () { prompt('Kopyalayın:', t); }); } catch (e) { prompt('Kopyalayın:', t); } }

  function yzMetin(m) { return '<div class="yz-metin">' + h(m).replace(/\n/g, '<br>') + '</div>'; }
  function yzAlt(c) { return '<p class="kucuk yz-alt">Yapay zekâ taslağı · ' + h(tarih(c.tarih, true)) + (c.usd ? ' · ~' + Number(c.usd).toFixed(4) + ' USD' : '') + '. Kontrol etmeden paylaşmayın.</p>'; }

  // ---------------- danışan yolculuğu ----------------
  var SUREC_DURUM = { tamam: ['✓', 'tamam'], gonderildi: ['…', 'danışanda bekliyor'], planli: ['◷', 'planlandı'], eksik: ['!', 'seans yapıldı, araç eksik'], bekliyor: ['', 'sırada'] };
  function surecEylemleri(a, id, k) {
    var b = [];
    if (a.durum === 'tamam') return a.elle ? '<button type="button" class="metin-d" data-sg="' + h(a.kod) + '">geri al</button>' : '';
    if (a.form && a.durum !== 'gonderildi') b.push('<button type="button" class="kucuk-d" data-sf="' + h(a.form) + '|' + h(a.hedef || '') + '|' + h(a.form_asama || '') + '">Formu gönder</button>');
    (a.formlar || []).forEach(function (f) { if (!f.durum) b.push('<button type="button" class="kucuk-d" data-sf="' + h(f.kod) + '|' + h(f.hedef || a.hedef || '') + '|' + h(f.asama) + '">' + (f.hedef === 'Koç' ? 'Gir: ' : 'Gönder: ') + h((FORM_KISA[f.kod] || f.kod) + (f.asama ? ' ' + f.asama : '')) + '</button>'); });
    if (a.davet) b.push('<button type="button" class="kucuk-d" data-sd2="1">Davet et</button>');
    if (a.kod === 'program') b.push('<a class="dugme kucuk-d" href="#/program-yeni?d=' + h(id) + '">Program aç</a>');
    if (a.kod === 'kimya' && a.durum !== 'planli') b.push('<button type="button" class="kucuk-d" data-sy="1">Kimya seansı planla</button>');
    if (a.elle || a.formlar || a.kod === 'kimya_form') b.push('<button type="button" class="ikincil kucuk-d" data-se="' + h(a.kod) + '">Tamamlandı</button>');
    return b.join('');
  }
  // Otomatik pilot anahtarı (danışan kartı, süreç kartının üstü)
  function otopilotKarti(op) {
    if (!op) return '';
    var kaynak = op.kisi === 'E' ? 'bu danışan için açık' : op.kisi === 'H' ? 'bu danışan için kapalı' : 'genel ayar: ' + op.genel.toLocaleLowerCase('tr');
    var OTUR = { OTOPILOT: 'Form', EPOSTA_FORM_HATIRLATMA: 'Hatırlatma', EPOSTA_EYLEM: 'Eylem takibi' };
    return '<div class="kart otopilot-kart" id="otopilot"><div class="kart-bas"><div><h2 style="margin:0">Otomatik pilot</h2><span class="kucuk">' + h(kaynak) + '</span></div>' +
      '<label class="dugme-anahtar"><input type="checkbox" id="op-anahtar"' + (op.acik ? ' checked' : '') + '><span aria-hidden="true"></span><b class="gorsel-gizli">Otomatik pilot</b></label></div>' +
      '<p class="kucuk">' + (op.acik ? 'Seans "Yapıldı" işaretlenince sıradaki formlar danışana kendiliğinden gider; 3 gün içinde doldurulmazsa bir kez hatırlatılır; çarşamba günleri açık eylemler için "Yaptım / Erteledim" e-postası gider. Senin dolduracağın formlar ve WhatsApp mesajları sende kalır.' : 'Kapalıyken formları süreç kartından sen gönderirsin.') + '</p>' +
      (op.son && op.son.length ? '<details><summary class="kucuk">Son otomatik işler</summary>' + op.son.map(function (x) { return '<p class="kucuk">' + h(tarih(x.tarih, true)) + ' · ' + h(OTUR[x.tur] || x.tur) + ': ' + h(x.aciklama) + '</p>'; }).join('') + '</details>' : '') +
      (op.kisi ? '<button type="button" class="metin-d" id="op-genel">Genel ayara bırak</button>' : '') + '</div>';
  }
  function otopilotBagla(id) {
    var a = el('#op-anahtar'), g = el('#op-genel');
    var kaydet = async function (v) {
      try { var r = await Api.cagir('otopilotAyarla', { danisan_id: id, durum: v }); bildir(r.gonderilen && r.gonderilen.length ? 'Otomatik pilot açık; ' + r.gonderilen.length + ' form gönderildi.' : r.otopilot.acik ? 'Otomatik pilot açık.' : 'Otomatik pilot kapalı.'); EKRANLAR.danisan(id); }
      catch (e) { hata(e); if (a) a.checked = !a.checked; }
    };
    if (a) a.onchange = function () { kaydet(a.checked ? 'E' : 'H'); };
    if (g) g.onclick = function () { kaydet(''); };
  }
  // ---------------- Hedef Ulaşma Ölçeği ----------------
  var GAS_AD = { '-2': 'beklenenden çok daha az', '-1': 'beklenenden az', '0': 'beklenen düzey', '1': 'beklenenden fazla', '2': 'beklenenden çok daha fazla' };
  var GAS_ALAN = { '-2': 'seviye_m2', '-1': 'seviye_m1', '0': 'seviye_0', '1': 'seviye_p1', '2': 'seviye_p2' };
  function gasYaz(v) { return v === '' || v === undefined || v === null ? '—' : (Number(v) > 0 ? '+' : '') + Number(v); }
  function tYaz(t) { return t === null || t === undefined ? '—' : String(t).replace('.', ','); }
  function hedefFormu(x) {
    x = x || {};
    var al = function (ad, et, ipucu, zor) { return '<label>' + et + (zor ? ' <span class="zorunlu">*</span>' : '') + '</label><input name="' + ad + '" value="' + h(x[ad] || '') + '" placeholder="' + h(ipucu) + '"' + (zor ? ' required' : '') + '>'; };
    return '<form class="hedef-form"' + (x.hedef_id ? ' data-hid="' + h(x.hedef_id) + '"' : '') + '>' + al('baslik', 'Hedef', 'Örn. Toplantılarda fikrimi söylemek', true) +
      al('seviye_p2', '+2 · beklenenden çok daha fazla', 'Gözlenebilir bir davranışla') + al('seviye_p1', '+1 · beklenenden fazla', '') +
      al('seviye_0', '0 · beklenen düzey (program sonunda)', 'Program bitince ulaşılması beklenen', true) + al('seviye_m1', '-1 · beklenenden az (çoğunlukla bugünkü durum)', '') + al('seviye_m2', '-2 · beklenenden çok daha az', 'Gerileme') +
      '<div class="dugmeler"><button type="submit" class="kucuk-d">' + (x.hedef_id ? 'Kaydet' : 'Hedefi ekle') + '</button>' + (x.hedef_id ? '<button type="button" class="ikincil kucuk-d" data-hvaz="1">Vazgeç</button>' : '') + '</div></form>';
  }
  function hedefKarti(g, programVar) {
    if (!g || (!g.hedefler.length && !programVar)) return '';
    var t = g.t || {};
    var liste = g.hedefler.map(function (x, i) {
      var isaret = function (lv) { return ['baslangic', 'ara', 'son'].filter(function (a) { return String(x[a]) === lv && x[a] !== ''; }).map(function (a) { return '<i class="gas-im ' + a + '" title="' + { baslangic: 'Başlangıç', ara: 'Ara', son: 'Son' }[a] + '">' + { baslangic: 'B', ara: 'A', son: 'S' }[a] + '</i>'; }).join(''); };
      var merdiven = ['2', '1', '0', '-1', '-2'].map(function (lv) { return '<div class="gas-bas' + (lv === '0' ? ' sifir' : '') + '"><span class="no">' + gasYaz(lv) + '</span><span class="ana">' + h(x[GAS_ALAN[lv]] || '—') + '</span><span class="im">' + isaret(lv) + '</span></div>'; }).join('');
      var puan = ['baslangic', 'ara', 'son'].map(function (a) {
        return '<div class="gas-puan"><span>' + { baslangic: 'Başlangıç', ara: 'Ara', son: 'Son' }[a] + '</span><div class="cipler">' + ['-2', '-1', '0', '1', '2'].map(function (lv) {
          return '<button type="button" class="cip' + (String(x[a]) === lv && x[a] !== '' ? ' secili' : '') + '" data-gp="' + h(x.hedef_id) + '|' + a + '|' + lv + '" aria-label="' + h({ baslangic: 'Başlangıç', ara: 'Ara', son: 'Son' }[a] + ' ' + gasYaz(lv) + ', ' + GAS_AD[lv]) + '">' + gasYaz(lv) + '</button>'; }).join('') + '</div></div>';
      }).join('');
      return '<div class="gas-hedef" id="gh-' + h(x.hedef_id) + '"><div class="kart-bas"><b>' + (i + 1) + '. ' + h(x.baslik) + '</b><span class="kucuk">' + gasYaz(x.baslangic) + ' → ' + gasYaz(x.ara) + ' → ' + gasYaz(x.son) + '</span></div>' +
        '<details><summary class="kucuk">Basamaklar</summary><div class="gas-merdiven">' + merdiven + '</div></details>' + puan +
        '<div class="dugmeler"><button type="button" class="metin-d" data-hduz="' + h(x.hedef_id) + '">Düzenle</button><button type="button" class="metin-d" data-hsil="' + h(x.hedef_id) + '">Kaldır</button></div><div class="hedef-duzen"></div></div>';
    }).join('');
    return '<div class="kart gas-kart" id="gas"><div class="kart-bas" style="flex-wrap:wrap"><div><h2 style="margin:0">Hedef Ulaşma Ölçeği</h2><span class="kucuk">T puanı · 50 beklenen düzey</span></div>' +
      '<div class="gas-t"><span>Başlangıç<b>' + tYaz(t.baslangic) + '</b></span><span>Ara<b>' + tYaz(t.ara) + '</b></span><span>Son<b>' + tYaz(t.son) + '</b></span></div></div>' +
      (liste || '<p class="bos">Henüz hedef yok. Keşif aşamasında belirlenen en çok 3 hedef için beş basamak yaz; ara ve son değerlendirmede puanla.</p>') +
      (g.hedefler.length < 3 ? '<details' + (g.hedefler.length ? '' : ' open') + '><summary>+ Hedef ekle</summary><p class="kucuk">Her basamak gözlenebilir bir davranışla yazılır. 0, program sonunda ulaşılması beklenen düzeydir; bugünkü durum çoğunlukla -1\'dir.</p>' + hedefFormu() + '</details>' : '') + '</div>';
  }
  function hedefBagla(g, id) {
    if (!el('#gas')) return;
    var gonder = function (f) { f.onsubmit = async function (ev) { ev.preventDefault(); var v = formVeri(f); v.danisan_id = id; if (f.dataset.hid) v.hedef_id = f.dataset.hid;
      try { await Api.cagir('hedefKaydet', { hedef: v }); bildir(f.dataset.hid ? 'Hedef güncellendi.' : 'Hedef eklendi.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; };
    hepsi('#gas .hedef-form').forEach(gonder);
    hepsi('#gas [data-gp]').forEach(function (b) { b.onclick = async function () {
      var p = b.dataset.gp.split('|'), sil = b.classList.contains('secili');
      try { await Api.cagir('hedefPuanla', { hedef_id: p[0], asama: p[1], puan: sil ? '' : p[2] }); bildir(sil ? 'Puan silindi.' : 'Puanlandı: ' + gasYaz(p[2]) + ', ' + GAS_AD[p[2]] + '.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
    hepsi('#gas [data-hduz]').forEach(function (b) { b.onclick = function () {
      var x = g.hedefler.filter(function (y) { return y.hedef_id === b.dataset.hduz; })[0], kap = el('#gh-' + b.dataset.hduz + ' .hedef-duzen');
      kap.innerHTML = hedefFormu(x); gonder(kap.querySelector('form')); kap.querySelector('[data-hvaz]').onclick = function () { kap.innerHTML = ''; }; }; });
    hepsi('#gas [data-hsil]').forEach(function (b) { b.onclick = async function () {
      if (!confirm('Hedef kaldırılsın mı? Puanları raporlardan da çıkar.')) return;
      try { await Api.cagir('hedefKaldir', { hedef_id: b.dataset.hsil }); bildir('Hedef kaldırıldı.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
  }
  // ---------------- Haftalık nabız (koç) ----------------
  function nabizKarti(nb) {
    if (!nb || !nb.son.length) return '';
    var cubuk = function (v, sinif) { return '<span class="nb-cubuk ' + sinif + '"><i style="width:' + Math.min(100, sayi(v) * 10) + '%"></i></span>'; };
    return '<div class="kart nabiz-kart"><h2>Haftalık nabız</h2><div class="renk-lejant"><span><i style="background:#002461"></i>Enerji</span><span><i style="background:#BA8323"></i>Hedefe yakınlık</span></div>' +
      nb.son.slice().reverse().map(function (x) {
        return '<div class="nb-satir"><span class="kucuk">' + h(tarih(x.tarih)) + '</span><div class="nb-cubuklar">' + cubuk(x.enerji, 'en') + cubuk(x.yakinlik, 'ya') + '</div><span class="nb-say">' + h(x.enerji) + ' · ' + h(x.yakinlik) + '</span>' +
          (x.not ? '<p class="kucuk nb-not">' + h(x.not) + '</p>' : '') + '</div>';
      }).join('') + '<p class="kucuk">Danışan haftada bir girer (1-10). Bugün ekranındaki "İlgi bekleyenler" düşük puanı ve düşüşü kendiliğinden gösterir.</p></div>';
  }
  // ---------------- Kaynaklar (danışan kartı) ----------------
  function kaynakKarti(l) {
    l = l || [];
    return '<div class="kart" id="kaynak-kart"><div class="kart-bas"><h2 style="margin:0">Kaynaklar</h2><a class="kucuk" href="#/kutuphane">Kütüphane</a></div>' +
      (l.length ? l.slice().reverse().map(function (x) {
        return '<div class="satir"><div class="ana"><b>' + h(x.ad) + '</b><span class="kucuk">' + h([x.hedef_rol, tarih(x.tarih, true), x.kaynak].filter(Boolean).join(', ')) + '</span></div>' +
          '<span class="etiket ' + (x.acildi ? 'yesil' : '') + '">' + (x.acildi ? 'Açıldı ' + h(tarih(x.acildi)) : 'Açılmadı') + '</span><button type="button" class="kucuk-d ikincil" data-kpk="' + h(x.paylasim_id) + '">Kaldır</button></div>';
      }).join('') : '<p class="bos">Paylaşılan kaynak yok. Kütüphaneye eklediğin kaynaklar tetiğe göre kendiliğinden ya da buradan elle paylaşılır.</p>') +
      '<form id="kp-form" class="form-ata"><label>Kütüphaneden paylaş</label><select name="kaynak_id"><option value="">Yükleniyor…</option></select>' +
      '<label class="satir-onay"><input type="checkbox" name="bildir" checked> E-postayla haber ver</label><div class="dugmeler"><button type="submit" class="kucuk-d">Paylaş</button></div></form></div>';
  }
  function kaynakBagla(id, d) {
    var f = el('#kp-form'); if (!f) return;
    Api.hizli('kaynakListe', {}).then(function (l) {
      var ac = l.filter(function (x) { return x.aktif !== 'H'; });
      f.kaynak_id.innerHTML = ac.length ? '<option value="">Kaynak seç</option>' + ac.map(function (x) { return '<option value="' + h(x.kaynak_id) + '">' + h(x.ad + ' (' + x.hedef_rol + ')') + '</option>'; }).join('') : '<option value="">Kütüphane boş</option>';
    }).catch(function () { f.kaynak_id.innerHTML = '<option value="">Liste alınamadı</option>'; });
    f.onsubmit = async function (ev) { ev.preventDefault(); if (!f.kaynak_id.value) { bildir('Bir kaynak seç.'); return; }
      try { var r = await Api.cagir('kaynakPaylas', { danisan_id: id, kaynak_id: f.kaynak_id.value, bildir: f.bildir.checked }); bildir(r.eposta_gitti ? 'Paylaşıldı ve e-postayla haber verildi.' : r.portal_kullanicisi_var ? 'Paylaşıldı.' : 'Paylaşıldı; kişi danışan alanına davet edilince görecek.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } };
    hepsi('[data-kpk]').forEach(function (b) { b.onclick = async function () { if (!confirm('Paylaşım kaldırılsın mı? Danışan alanından da kalkar.')) return;
      try { await Api.cagir('kaynakPaylasimKaldir', { paylasim_id: b.dataset.kpk }); bildir('Paylaşım kaldırıldı.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
  }

  // ---------------- Teklif bağlantısı (aday) ----------------
  function teklifBolumu(t) {
    if (!t || !t.length) return '';
    return '<div class="teklif-bolum" id="teklif"><h3>Teklif sayfası</h3><p class="kucuk">' + (t.length > 1 ? t.length + ' paket yan yana gösterilir; aday birini seçer.' : 'Aday paketi inceler ve tek dokunuşla onaylar; program Aktif olur, ödeme planı ve danışan alanı daveti kendiliğinden gelir.') +
      (t[0].goruldu ? ' <span class="etiket yesil">Görüldü ' + h(tarih(t[0].goruldu, true)) + '</span>' : '') + '</p>' +
      '<label>Konuştuğumuz hedefler (sayfada görünür)</label><textarea id="tk-not" rows="3" placeholder="Örn. Sunumlarda sakin kalmak, sınır koymak, haftalık plan">' + h(t[0].not || '') + '</textarea>' +
      '<label class="satir-onay"><input type="checkbox" id="tk-eposta"> E-postayla da gönder</label><div class="dugmeler"><button type="button" class="kucuk-d" id="tk-olustur">Teklif bağlantısı oluştur</button></div><div id="tk-sonuc"></div></div>';
  }
  function teklifBagla(id) {
    var b = el('#tk-olustur'); if (!b) return;
    b.onclick = async function () {
      try {
        var r = await Api.cagir('teklifBaglantisi', { danisan_id: id, not: el('#tk-not').value, eposta: el('#tk-eposta').checked });
        el('#tk-sonuc').innerHTML = '<p class="kucuk">Bağlantı 21 gün geçerli' + (r.eposta_gitti ? '; e-postayla gönderildi' : '') + '.</p><div class="dugmeler">' + (r.wa_url ? '<a class="dugme wa kucuk-d" target="_blank" rel="noopener" href="' + h(r.wa_url) + '">WhatsApp\'ta gönder</a>' : '') +
          '<button type="button" class="ikincil kucuk-d" id="tk-kopya">Bağlantıyı kopyala</button><a class="dugme ikincil kucuk-d" target="_blank" rel="noopener" href="' + h(r.url) + '">Sayfayı gör</a></div>';
        el('#tk-kopya').onclick = function () { kopyala(r.url, 'Bağlantı kopyalandı.'); };
      } catch (e) { hata(e); }
    };
  }
  function onKesifKarti(o) {
    if (!o) return '';
    return '<div class="kart"><h2>Ön keşif</h2><p class="kucuk">Kimya öncesi adayın yanıtları · ' + h(tarih(o.tarih, true)) + '</p>' + o.sorular.filter(function (q) { return q.yanit; }).map(function (q) { return '<p><b class="kucuk">' + h(q.metin) + '</b><br>' + h(q.yanit) + '</p>'; }).join('') + '</div>';
  }
  // ---------------- Güçlü yönler, maç günü, antrenör ipucu ----------------
  function gucKarti(k, d) {
    var g = k.guc || { yonler: [] }, sporcu = d.alti18 === 'E' || d.tur === 'Sporcu';
    var yon = ''; for (var i = 0; i < 5; i++) yon += '<input name="yon" value="' + h(g.yonler[i] || '') + '" placeholder="' + (i === 0 ? 'Örn. Takım ruhu' : '') + '" aria-label="Güçlü yön ' + (i + 1) + '">';
    var mac = (k.mac && k.mac.kayitlar) || [];
    return '<div class="kart" id="guc-kart"><h2>' + (sporcu ? 'Güçlü yönler ve maç günü' : 'Güçlü yönler') + '</h2><form id="guc-form">' +
      '<label>Güçlü yönler (en çok 5, danışanın dilinde)</label><div class="guc-girdi">' + yon + '</div>' +
      '<label>Güç cümlesi</label><input name="guclu_cumle" value="' + h(g.cumle || '') + '" placeholder="Örn. Baskı anında nefesini bulursun.">' +
      (sporcu ? '<label>Maç günü rutini (her satır bir adım)</label><textarea name="mac_rutini" rows="4" placeholder="Dört sayıda nefes al, dört sayıda ver&#10;Odak kelimeni söyle&#10;İlk görevini düşün">' + h((k.mac && k.mac.rutin || []).join('\n')) + '</textarea>' +
        '<label>Antrenöre destek ipucu (seans içeriği değil, genel bir öneri)</label><input name="antrenor_ipucu" value="' + h(k.antrenor_ipucu || '') + '" placeholder="Örn. Maç öncesi kısa ve net yönlendirme iyi geliyor.">' : '') +
      '<p class="kucuk">Danışan alanında kart olarak görünür' + (d.alti18 === 'E' ? '; veliye ancak sporcu paylaşırsa görünür' : '') + (sporcu ? '. Antrenör ipucunu kulüp antrenörü görür.' : '.') + '</p>' +
      '<div class="dugmeler"><button type="submit" class="kucuk-d">Kaydet</button></div></form>' +
      (mac.length ? '<h3>Maç günlüğü</h3>' + mac.map(function (m) { return '<div class="satir"><div class="ana"><b>' + h(tarih(m.tarih)) + (m.etkinlik ? ' · ' + h(m.etkinlik) : '') + ' · his ' + h(m.his) + '/10</b><span class="kucuk">' + h([m.iyi ? 'İyi: ' + m.iyi : '', m.ogrendim ? 'Öğrendim: ' + m.ogrendim : '', m.sonraki ? 'Sonraki: ' + m.sonraki : ''].filter(Boolean).join(' · ')) + '</span></div>' + (m.paylas === 'E' ? '<span class="etiket">veliyle paylaşıldı</span>' : '') + '</div>'; }).join('') : '') + '</div>';
  }
  function gucBagla(id) {
    var f = el('#guc-form'); if (!f) return;
    f.onsubmit = async function (ev) { ev.preventDefault();
      var v = { danisan_id: id, guclu_yonler: Array.prototype.map.call(f.querySelectorAll('[name=yon]'), function (x) { return x.value; }), guclu_cumle: f.guclu_cumle.value };
      if (f.mac_rutini) v.mac_rutini = f.mac_rutini.value; if (f.antrenor_ipucu) v.antrenor_ipucu = f.antrenor_ipucu.value;
      try { await Api.cagir('guclerKaydet', v); bildir('Kaydedildi.'); } catch (e) { hata(e); } };
  }
  function gunlukKarti(l) {
    if (!l || !l.length) return '';
    return '<div class="kart"><h2>Farkındalık defteri</h2><p class="kucuk">Danışanın seninle paylaştığı kayıtlar.</p>' + l.slice(0, 8).map(function (x) {
      return '<div class="gunluk-kayit"><b class="kucuk">' + h(tarih(x.tarih)) + '</b>' + (x.fark_et ? '<p><span class="fyd">Fark et</span>' + h(x.fark_et) + '</p>' : '') + (x.yonet ? '<p><span class="fyd">Yönet</span>' + h(x.yonet) + '</p>' : '') + (x.donustur ? '<p><span class="fyd">Dönüştür</span>' + h(x.donustur) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // ---------------- Yolculuk kitabı ----------------
  function kitapKarti(d) {
    return '<div class="kart"><details id="kitap-det"><summary><b>Yolculuk kitabı</b></summary><p class="kucuk">Mezuniyette danışana kişisel bir PDF: hedeflerde ulaşılan düzey, Yaşam Çarkı ilk ve son, attığı adımlar, paylaştığı farkındalıklar, bakım planı ve senin mesajın. Seans notları girmez.</p>' +
      '<label>Koçundan (kapanış mesajın)</label><textarea id="kitap-mesaj" rows="4" placeholder="' + h((d.hitap || ilkAdJs(d.ad_soyad)) + ', bu yolculukta…') + '"></textarea>' +
      '<label class="satir-onay"><input type="checkbox" id="kitap-paylas" checked> Danışan alanında paylaş</label><div class="dugmeler"><button type="button" class="kucuk-d" id="kitap-olustur">Yolculuk kitabını oluştur</button></div><div id="kitap-sonuc"></div></details></div>';
  }
  function ilkAdJs(a) { return String(a || '').trim().split(/\s+/)[0] || ''; }
  function kitapBagla(id) {
    var b = el('#kitap-olustur'); if (!b) return;
    b.onclick = async function () { try { var r = await Api.cagir('yolculukKitabi', { danisan_id: id, mesaj: el('#kitap-mesaj').value, paylas: el('#kitap-paylas').checked });
      el('#kitap-sonuc').innerHTML = '<p class="kucuk">Kaydedildi: <a target="_blank" rel="noopener" href="' + h(r.url) + '">' + h(r.ad) + '</a>' + (r.belge.portalda === 'E' ? '; danışan alanında Belgeler\'de.' : '.') + '</p>'; bildir('Yolculuk kitabı hazır.'); } catch (e) { hata(e); } };
  }
  // ---------------- Fatura (e-SMM PDF) ----------------
  function faturaDugmesi(o) {
    if (o.durum !== 'Ödendi' || sayi(o.tahsil_edilecek) <= 0) return '';
    return o.fatura_dosya_id ? '<button class="kucuk-d ikincil" data-fac="' + h(o.odeme_id) + '">Fatura</button>' : '<label class="dugme ikincil kucuk-d dosya-d">Fatura yükle<input type="file" accept="application/pdf,image/*" data-fy="' + h(o.odeme_id) + '" hidden></label>';
  }
  function faturaBagla() {
    hepsi('[data-fy]').forEach(function (i) { i.onchange = async function () { if (!i.files[0]) return;
      try { var d = await dosyaOku(i.files[0], 10); await Api.cagir('faturaYukle', { odeme_id: i.dataset.fy, dosya: d }); bildir('Fatura yüklendi; danışan alanında indirilebilir.'); yonlendir(); } catch (e) { hata(e); } }; });
    hepsi('[data-fac]').forEach(function (b) { b.onclick = function () { dosyaIndir('faturaIndir', { odeme_id: b.dataset.fac }); }; });
  }

  function surecKarti(sr, id) {
    if (!sr) return '';
    var asamalar = sr.asamalar.map(function (as) {
      var adim = sr.adimlar.filter(function (a) { return a.asama === as && !a.istege_bagli; });
      var bitti = adim.length && adim.every(function (a) { return a.durum === 'tamam'; });
      var c = as === sr.asama ? 'simdi' : (bitti ? 'gecti' : '');
      return '<li class="' + c + '">' + h(as) + '</li>';
    }).join('');
    var tamam = sr.adimlar.filter(function (a) { return a.durum === 'tamam'; }).length;
    var a = sr.sira;
    var tkn = a && a.teknik ? teknikBul(a.teknik) : null;
    var sira = a ? '<div class="sira-adim"><span class="kucuk">Sıradaki adım</span><b>' + h(a.baslik) + '</b><span class="kucuk">' + h(a.belge || '') + (a.kilometre ? ' · hedef: ' + h(a.kilometre) : '') + '</span>' +
      (a.durum && a.durum !== 'bekliyor' ? '<span class="kucuk">Durum: ' + h(SUREC_DURUM[a.durum][1]) + '</span>' : '') +
      (tkn ? '<span class="kucuk">Seansta araç: ' + h(tkn.kod + ' ' + tkn.ad) + '</span>' : '') + (a.bilgi ? '<span class="kucuk">' + h(a.bilgi) + '</span>' : '') +
      '<div class="dugmeler">' + surecEylemleri(a, id) + '</div></div>' : '<div class="sira-adim"><b>Yolculuk tamamlandı.</b><span class="kucuk">Mezuniyet ve devir yapıldı.</span></div>';
    var liste = sr.asamalar.map(function (as) {
      var l = sr.adimlar.filter(function (x) { return x.asama === as; });
      if (!l.length) return '';
      return '<h3>' + h(as) + '</h3>' + l.map(function (x) {
        var ds = SUREC_DURUM[x.durum] || SUREC_DURUM.bekliyor;
        return '<div class="satir surec-adim ' + h(x.durum) + '"><span class="sd" title="' + h(ds[1]) + '">' + ds[0] + '</span><div class="ana"><b>' + h(x.baslik) + (x.istege_bagli ? ' <span class="kucuk">(isteğe bağlı)</span>' : '') + '</b><span class="kucuk">' + h(x.belge || '') +
          (x.durum !== 'bekliyor' && x.durum !== 'tamam' ? ' · ' + h(ds[1]) : '') + '</span></div><div class="se">' + surecEylemleri(x, id) + '</div></div>';
      }).join('');
    }).join('');
    return '<div class="kart surec-kart" id="surec"><h2>Süreç</h2><ol class="asamalar">' + asamalar + '</ol>' + sira +
      '<details><summary>Tüm adımlar · ' + tamam + '/' + sr.adimlar.length + ' tamam' + (sr.eksik ? ' · ' + sr.eksik + ' eksik' : '') + '</summary>' + liste +
      '<p class="kucuk">Adımlar veriden kendiliğinden işaretlenir: form yanıtı, onay, yapılan seans, eylem planı. Kâğıtla ya da başka yolla yapılanları "Tamamlandı" ile işaretleyin.</p></details></div>';
  }
  function surecBagla(sr, id) {
    hepsi('#surec [data-sf]').forEach(function (b) { b.onclick = async function () {
      var p = b.dataset.sf.split('|');
      try { var r = await Api.cagir('formAta', { danisan_id: id, form_kodu: p[0], hedef_rol: p[1] || undefined, asama: p[2] || '' });
        if (p[1] === 'Koç') { location.hash = '#/p-form/' + r.gorev.gorev_id; return; }
        bildir(r.eposta_gitti ? 'Form gönderildi ve e-postayla haber verildi.' : r.portal_kullanicisi_var ? 'Form gönderildi.' : 'Form hazır; kişi danışan alanına davet edilince görecek.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
    hepsi('#surec [data-se], #surec [data-sg]').forEach(function (b) { b.onclick = async function () {
      try { await Api.cagir('surecIsaretle', { danisan_id: id, program_id: sr.program_id, adim: b.dataset.se || b.dataset.sg, geri: !!b.dataset.sg }); EKRANLAR.danisan(id); } catch (e) { hata(e); } }; });
    hepsi('#surec [data-sd2]').forEach(function (b) { b.onclick = function () { var pk = el('.portal-kart'); if (pk) pk.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    hepsi('#surec [data-sy]').forEach(function (b) { b.onclick = function () { var dt = el('#ys-det'); if (dt) { dt.open = true; dt.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }; });
  }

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
  function portalMi() { return ['Danışan', 'Veli', 'Kurum', 'Antrenör'].indexOf(rol()) !== -1; }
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
    var acikEkran = ad === 'giris' || ad === 'ey' || ad === 'nb' || ad === 'tk' || ad === 'ok' || ad === 'ot'; // ey: "Yaptım / Erteledim", nb: haftalık nabız; e-postadaki girişsiz bağlantılar
    if (!Api.token() && !acikEkran) { location.hash = '#/giris'; return; }
    var portalEkrani = ad === 'p' || ad.indexOf('p-') === 0;
    if (Api.token() && portalMi() && !portalEkrani && !acikEkran) { location.hash = '#/p'; return; }
    if (Api.token() && !portalMi() && portalEkrani && ad !== 'p-form') { location.hash = '#/bugun'; return; }
    menuKur();
    document.body.setAttribute('data-ekran', ad);
    document.body.setAttribute('data-rol', portalMi() ? 'portal' : 'koc');
    document.body.setAttribute('data-rol-ad', Api.token() ? rol() : '');
    document.getElementById('menu').hidden = acikEkran;
    var detay = /^(danisan|kurum|seans|program-yeni|danisan-form|kurum-form|p-form|p-onay|kutuphane|harita|saatler|p-mac|p-gunluk|p-hizli)$/.test(ad);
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
    E.innerHTML = '<div class="giris-sayfa"><section class="giris-foto"><span class="logo"><span class="noti">NOTI</span><span class="self">SELF</span></span>' +
      '<span class="slogan-k">Fark Et . Yönet . Dönüştür</span><blockquote>Şu an neyi fark edersen dönüşüm başlar?</blockquote></section>' +
      '<section class="giris-panel"><div class="ic"><h1 id="g-baslik">Hoş geldin</h1><p class="aciklama" id="g-aciklama">E-posta adresini yaz; 6 haneli giriş kodu e-postana gelir. Şifre yok.</p>' +
      (url ? '' : '<label>Uygulama adresi (Apps Script /exec)</label><input id="g-url" placeholder="https://script.google.com/macros/s/…/exec">') +
      '<form id="g1"><label>E-posta</label><input name="eposta" type="email" autocomplete="email" required value="' + h(localStorage.getItem('notiself_eposta') || '') + '">' +
      '<div class="dugmeler"><button type="submit">Kod gönder</button></div></form>' +
      '<form id="g2" hidden><label>Gelen kod</label><input name="kod" class="kod-giris" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······" required>' +
      '<div class="dugmeler"><button type="submit">Giriş yap</button><button type="button" class="ikincil" id="g-geri">E-postayı değiştir</button></div></form>' +
      '<p class="not">18 yaşından küçük danışanlarda giriş veli e-postasıyla yapılır.</p></div></section></div>';
    var eposta = '';
    el('#g1').onsubmit = async function (ev) {
      ev.preventDefault();
      var u = el('#g-url'); if (u && u.value.trim()) localStorage.setItem('notiself_api', Api.temizUrl(u.value));
      eposta = formVeri(ev.target).eposta; localStorage.setItem('notiself_eposta', eposta);
      var b = ev.target.querySelector('button'); b.disabled = true;
      try { var r = await Api.cagir('kodIste', { eposta: eposta }); bildir(r.mesaj || 'Kod gönderildi.'); el('#g1').hidden = true; el('#g2').hidden = false; el('#g-baslik').textContent = 'Kodu gir'; el('#g-aciklama').textContent = eposta + ' adresine 6 haneli bir kod gönderdik. Kod 10 dakika geçerli.'; el('#g2 input').focus(); }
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
    el('#g-geri').onclick = function () { el('#g1').hidden = false; el('#g2').hidden = true; el('#g-baslik').textContent = 'Hoş geldin'; el('#g-aciklama').textContent = 'E-posta adresini yaz; 6 haneli giriş kodu e-postana gelir. Şifre yok.'; };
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

    // Kahraman alanı: tarih, selam, gün özeti
    var ay0 = b.ay || {};
    var kocAd = String(S.ayar.KOC_ADI || '').trim().split(/\s+/)[0];
    var hapler = ['<span class="hap">' + (planli ? planli + ' seans' : 'Bugün seans yok') + '</span>'];
    if (b.kuyruk.length) hapler.push('<button type="button" class="hap" data-kaydir="mesaj-kart">' + b.kuyruk.length + ' mesaj hazır</button>');
    if (ay0.geciken_odeme) hapler.push('<a class="hap uyari-hap" href="#/odemeler">' + ay0.geciken_odeme + ' ödeme gecikti</a>');
    if (b.geciken_eylemler.length) hapler.push('<button type="button" class="hap" data-kaydir="eylem-kart">' + b.geciken_eylemler.length + ' eylem gecikti</button>');
    if (b.ilgi_bekleyenler && b.ilgi_bekleyenler.length) hapler.push('<button type="button" class="hap" data-kaydir="ilgi-kart">' + b.ilgi_bekleyenler.length + ' kişi ilgi bekliyor</button>');
    if (b.odeme_bildirimleri && b.odeme_bildirimleri.length) hapler.push('<button type="button" class="hap" data-kaydir="ob-kart">' + b.odeme_bildirimleri.length + ' ödeme bildirimi</button>');
    var s = '<section class="kahraman"><span class="ust-yazi">' + GUN_TAM[d0.getDay()] + ', ' + d0.getDate() + ' ' + AY_TAM[d0.getMonth()] + '</span>' +
      '<h1>' + selam() + (kocAd ? ', ' + h(kocAd) : '') + '</h1><p>' + h(ozet) + '</p><div class="hapler">' + hapler.join('') + '</div></section>';

    // Sıradaki seans: bugün henüz saati gelmemiş ilk planlı seans, yoksa sonraki gün
    var sk = (b.rota || []).filter(function (x) { return x.durum === 'Planlandı' && saat(x.tarih_saat) >= simdiSaat; })[0] || b.sonraki || null;
    var skZaman = '';
    if (sk) {
      if (String(sk.tarih_saat).slice(0, 10) === bugunStr) {
        var p0 = saat(sk.tarih_saat).split(':'), dk = (+p0[0] * 60 + +p0[1]) - (simdi.getHours() * 60 + simdi.getMinutes());
        skZaman = dk <= 0 ? 'şimdi' : dk < 60 ? dk + ' dk sonra' : Math.floor(dk / 60) + ' sa ' + (dk % 60 ? (dk % 60) + ' dk ' : '') + 'sonra';
      } else skZaman = tarih(sk.tarih_saat);
    }
    s += '<section class="kart ust-kart">' + (sk ? '<div class="kart-bas"><span class="goz">Sıradaki seans</span><span class="etiket">' + h(skZaman) + '</span></div>' +
      '<div class="kisi-satir" style="display:flex;gap:.8rem;align-items:center"><span class="avatar lac">' + h(basHarf(sk.danisan_ad || sk.urun || 'T')) + '</span><div><h2>' + h(sk.danisan_ad || (sk.urun ? sk.urun + ' grubu' : 'Takım seansı')) + '</h2>' +
      '<span class="kucuk">' + h([saat(sk.tarih_saat), sk.tur + (sk.sira ? ' ' + sk.sira : ''), sk.yontem].filter(Boolean).join(' · ')) + '</span></div></div>' +
      '<div class="iki-dugme"><a class="dugme" href="#/seans/' + h(sk.seans_id) + '">Seansı aç</a>' + (sk.danisan_id ? '<a class="dugme ikincil" href="#/danisan/' + h(sk.danisan_id) + '">Danışan kartı</a>' : '<a class="dugme ikincil" href="#/danisanlar">Danışanlar</a>') + '</div>'
      : '<span class="goz">Sıradaki seans</span><p class="bos" style="margin:.5rem 0 0">Planlı seans yok. Danışan kartından seans ekleyebilir ya da randevu takvimini bağlayabilirsin.</p><div class="iki-dugme"><a class="dugme" href="#/danisanlar">Danışanlar</a><a class="dugme ikincil" href="#/danisan-form">Yeni danışan</a></div>') + '</section>';

    // Hızlı işlemler
    s += '<nav class="hizli" aria-label="Hızlı işlemler">' +
      '<a href="#/danisan-form"><span class="ik-kutu">' + IK.kisi + '</span>Yeni danışan</a>' +
      '<a href="#/bugun" data-kaydir="mesaj-kart"><span class="ik-kutu">' + IK.mesaj + (b.kuyruk.length ? '<span class="rozet">' + b.kuyruk.length + '</span>' : '') + '</span>Mesajlar</a>' +
      '<a href="#/harita"><span class="ik-kutu"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="4.5" height="14" rx="1.5"/><rect x="9.75" y="5" width="4.5" height="9" rx="1.5"/><rect x="16" y="5" width="4.5" height="11" rx="1.5"/></svg></span>Harita</a>' +
      '<a href="#/raporlar"><span class="ik-kutu">' + IK.grafik + '</span>Raporlar</a>' +
      '</nav>';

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

    var mesajKart = '<section class="kart" id="mesaj-kart"><h2>Gönderilecek mesajlar</h2>' + (b.kuyruk.length ? b.kuyruk.map(function (q) {
      return '<div class="satir"><div class="ana"><b>' + h(q.danisan_ad) + '</b><span class="kucuk">' + h(aciklamaYaz(q)) + '</span></div>' +
        '<button class="wa kucuk-d" data-wa="' + h(q.is_id) + '">WhatsApp</button><button class="ikincil kucuk-d" data-atla="' + h(q.is_id) + '">Atla</button></div>';
    }).join('') : '<p class="bos">Bekleyen mesaj yok. Hatırlatmalar seanstan ve vadeden önce burada hazır olur.</p>') + '</section>';

    // Bu hafta
    var haftaKart = '<section class="kart"><h2>Bu hafta</h2><div class="hafta">' + (b.hafta || []).map(function (g, i) {
      var t = tarihNesne(g.gun), noktalar = '';
      for (var j = 0; j < Math.min(g.sayi, 4); j++) noktalar += '<i></i>';
      return '<button type="button" class="gunk' + (i === 0 ? ' bugun' : '') + (g.sayi ? '' : ' bos-gun') + '" data-gun="' + i + '" aria-label="' + h(GUN_TAM[t.getDay()] + ' ' + t.getDate() + ', ' + g.sayi + ' seans') + '"><span>' + GUNLER[t.getDay()] + '</span><b>' + t.getDate() + '</b><em>' + noktalar + (g.sayi > 4 ? '+' : '') + '</em></button>';
    }).join('') + '</div><div id="gun-detay"></div>' +
      ((b.hafta || []).some(function (g) { return g.sayi; }) ? '' : '<p class="bos">Önümüzdeki 7 günde planlı seans yok. Seans eklendikçe günlerin altında nokta görünür; güne dokununca o günün seansları açılır.</p>') + '</section>';

    var surecKart = (b.surec_isleri && b.surec_isleri.length) ? '<section class="kart"><details' + (b.surec_isleri.length <= 3 ? ' open' : '') + '><summary><b>Süreçte sıradaki işler</b> · ' + b.surec_isleri.length + '</summary>' + b.surec_isleri.map(function (x) {
      return '<a class="satir bag" href="#/danisan/' + h(x.danisan_id) + '"><div class="ana"><b>' + h(x.ad_soyad) + '</b><span class="kucuk">' + h(x.asama) + ' · ' + h(x.yapilacak) + '</span></div>' + (x.eksik ? '<span class="etiket altin">' + x.eksik + ' eksik</span>' : '') + '</a>';
    }).join('') + '</details></section>' : '';

    // Ay özeti
    var ay = b.ay || {};
    var tahsil = sayi(ay.tahsil), bekleyenT = sayi(ay.bekleyen), oran = tahsil + bekleyenT > 0 ? tahsil / (tahsil + bekleyenT) : 0;
    var ayKart = '<section class="kart"><div class="kart-bas"><h2>' + AY_TAM[d0.getMonth()] + ' özeti</h2><a class="kucuk" href="#/raporlar">Raporlar</a></div><div class="ay-ozet">' +
      halka(oran, 112, 9, '<b style="font-size:1.45rem">%' + Math.round(oran * 100) + '</b><span>tahsil edildi</span>', { etiket: 'Bu ayın tahsilatı yüzde ' + Math.round(oran * 100) }) +
      '<div style="min-width:0"><span class="kucuk">Bu ay tahsilat</span><div class="tutar para">' + para(tahsil) + '</div><span class="kucuk">Bekleyen ' + para(bekleyenT) + (ay.geciken_odeme ? ' · <b style="color:#8A2A1C">' + ay.geciken_odeme + ' gecikti</b>' : '') + '</span></div></div>' +
      '<div class="mini-say"><div><b>' + (ay.aktif_danisan || 0) + '</b><span>aktif danışan</span></div><div><b>' + (b.aktif_program || 0) + '</b><span>aktif program</span></div><div><b>' + (ay.yapilan_seans || 0) + '</b><span>seans bu ay</span></div></div></section>';

    var odemeKart = '<section class="kart"><h2>Vadesi gelen ödemeler</h2>' + (b.odemeler.length ? b.odemeler.map(function (o) {
      var f = gunFark(bugunStr, o.vade), ne = f < 0 ? (-f) + ' gün geçti' : f === 0 ? 'bugün' : f + ' gün sonra';
      return '<div class="satir"><div class="ana"><b>' + h(o.danisan_ad) + '</b><span class="kucuk">' + h(o.taksit_no) + '. taksit, ' + ne + '</span></div><span class="para">' + para(o.tahsil_edilecek) + '</span>' + durumEtiketi(o.durum) + '</div>';
    }).join('') + '<div class="dugmeler"><a class="dugme ikincil kucuk-d" href="#/odemeler">Tüm ödemeler</a></div>' : '<p class="bos">Önümüzdeki 7 günde vade yok.</p>') + '</section>';

    var eylemKart = b.geciken_eylemler.length ? '<section class="kart" id="eylem-kart"><h2>Süresi geçen eylemler</h2>' + b.geciken_eylemler.map(function (e) {
      return '<a class="satir bag" href="#/danisan/' + h(e.danisan_id) + '"><div class="ana"><b>' + h(e.ne) + '</b><span class="kucuk">' + h(e.danisan_ad) + ', ' + h(tarih(e.bitis_tarihi)) + '</span></div></a>';
    }).join('') + '</section>' : '';

    // 1.0: ödeme bildirimleri, kesilecek e-SMM, geciken formlar, otomatik pilot
    var obKart = (b.odeme_bildirimleri && b.odeme_bildirimleri.length) ? '<section class="kart" id="ob-kart"><h2>Onay bekleyen ödeme bildirimleri</h2>' + b.odeme_bildirimleri.map(function (o) {
      return '<div class="odeme-satir"><div class="od-ust"><b>' + h(o.danisan_ad) + '</b><span class="para">' + para(o.tahsil_edilecek) + '</span></div><div class="od-alt"><span class="kucuk">' + h(o.urun || '') + ', ' + h(o.taksit_no) + '. taksit; ' + h(bildirimAlt(o)) + '</span></div><div class="od-dugme">' + bildirimDugmeleri(o) + '</div></div>';
    }).join('') + '</section>' : '';
    var esmmKart = (b.esmm_bekleyen && b.esmm_bekleyen.length) ? '<section class="kart"><details' + (b.esmm_bekleyen.length <= 3 ? ' open' : '') + '><summary><b>Kesilecek e-SMM</b> · ' + b.esmm_bekleyen.length + '</summary>' + b.esmm_bekleyen.map(function (o) {
      return '<div class="satir"><div class="ana"><b>' + h(o.danisan_ad) + '</b><span class="kucuk">' + h(o.urun || '') + ', ' + h(o.taksit_no) + '. taksit, tahsil ' + h(tarih(o.tahsil_tarihi)) + '</span></div><span class="para">' + para(o.tahsil_edilecek) + '</span><button class="kucuk-d ikincil" data-esmm="' + h(o.odeme_id) + '">No gir</button></div>';
    }).join('') + '<p class="kucuk">GİB portalında kestikten sonra numarasını gir; liste kendiliğinden kısalır.</p></details></section>' : '';
    var gfKart = (b.geciken_formlar && b.geciken_formlar.length) ? '<section class="kart"><details><summary><b>7 günü geçen formlar</b> · ' + b.geciken_formlar.length + '</summary>' + b.geciken_formlar.map(function (x) {
      return '<a class="satir bag" href="#/danisan/' + h(x.danisan_id) + '"><div class="ana"><b>' + h(x.danisan_ad) + '</b><span class="kucuk">' + h(x.baslik) + ' · ' + h(x.hedef_rol.toLocaleLowerCase('tr')) + 'de ' + x.gun + ' gündür bekliyor</span></div></a>';
    }).join('') + '</details></section>' : '';
    var op = b.otopilot || null, OTUR = { OTOPILOT: 'form', EPOSTA_FORM_HATIRLATMA: 'hatırlatma', EPOSTA_EYLEM: 'eylem takibi' };
    var opKart = !op ? '' : (op.acik_danisan ? '<section class="kart"><details><summary><b>Otomatik pilot, son 7 gün</b> · ' + (op.form + op.hatirlatma + op.eylem) + ' iş</summary>' +
      '<div class="mini-say"><div><b>' + op.form + '</b><span>form gönderdi</span></div><div><b>' + op.hatirlatma + '</b><span>hatırlattı</span></div><div><b>' + op.eylem + '</b><span>eylem takibi</span></div></div>' +
      op.son.map(function (x) { return '<a class="satir bag" href="#/danisan/' + h(x.danisan_id) + '"><div class="ana"><b>' + h(x.danisan_ad) + '</b><span class="kucuk">' + h(tarih(x.tarih, true)) + ' · ' + h(OTUR[x.tur] || '') + ': ' + h(x.aciklama) + '</span></div></a>'; }).join('') +
      '<p class="kucuk">' + op.acik_danisan + ' aktif danışanda açık.</p></details></section>'
      : '<section class="kart"><h2>Otomatik pilot kapalı</h2><p class="kucuk">Açarsan seans sonrası formlar, hatırlatmalar ve çarşamba eylem takibi kendiliğinden gider. Genel olarak Ayarlar\'dan ya da danışan kartından kişi bazında açabilirsin.</p><div class="dugmeler"><a class="dugme ikincil kucuk-d" href="#/ayarlar">Ayarlara git</a></div></section>');
    var ilgiKart = (b.ilgi_bekleyenler && b.ilgi_bekleyenler.length) ? '<section class="kart ilgi-kart" id="ilgi-kart"><h2>İlgi bekleyenler</h2>' + b.ilgi_bekleyenler.slice(0, 6).map(function (x) {
      return '<a class="satir bag" href="#/danisan/' + h(x.danisan_id) + '"><div class="ana"><b>' + h(x.danisan_ad) + '</b><span class="kucuk">' + h(x.nedenler.join(' · ')) + '</span></div></a>';
    }).join('') + (b.ilgi_bekleyenler.length > 6 ? '<p class="kucuk">+' + (b.ilgi_bekleyenler.length - 6) + ' kişi daha</p>' : '') + '<p class="kucuk">Nabız, eylem, form, seans ve ödeme işaretlerinden; karar senin.</p></section>' : '';
    var planKart = (b.plan_onerisi && b.plan_onerisi.length) ? '<section class="kart" id="plan-kart"><h2>Bu hafta planlanacaklar</h2>' + b.plan_onerisi.slice(0, 6).map(function (x) {
      return '<a class="satir bag" href="' + (x.danisan_id ? '#/danisan/' + h(x.danisan_id) : '#/kurum/' + h(x.kurum_id)) + '"><div class="ana"><b>' + h(x.ad) + '</b><span class="kucuk">' + h(x.neden) + '</span></div>' + (x.tur === 'yenileme' ? '<span class="etiket altin">yenileme</span>' : '') + '</a>';
    }).join('') + '<p class="kucuk">Kalan seans, geçerlilik ve son seanstan geçen süreye göre.</p></section>' : '';
    var gasKart = (b.gas_puanlanacak && b.gas_puanlanacak.length) ? '<section class="kart"><h2>Hedef puanlama zamanı</h2>' + b.gas_puanlanacak.map(function (x) {
      return '<a class="satir bag" href="#/danisan/' + h(x.danisan_id) + '"><div class="ana"><b>' + h(x.danisan_ad) + '</b><span class="kucuk">' + (x.asama === 'ara' ? 'Program yarıyı geçti; ara puan bekliyor' : 'Son seans yaklaştı; son puan bekliyor') + '</span></div></a>';
    }).join('') + '</section>' : '';
    var yanitKart = (b.yeni_yanitlar && b.yeni_yanitlar.length) ? '<section class="kart"><h2>Yeni form yanıtları</h2>' + b.yeni_yanitlar.map(function (y) {
      return '<a class="satir bag" href="#/danisan/' + h(y.danisan_id) + '"><div class="ana"><b>' + h(y.danisan_ad) + '</b><span class="kucuk">' + h(y.baslik) + (y.gonderim ? ', ' + h(tarih(y.gonderim, true)) : '') + '</span></div><span class="etiket altin">yeni</span></a>';
    }).join('') + '</section>' : '';
    s += '<div class="izgara"><div>' + rotaKart + ilgiKart + obKart + yanitKart + mesajKart + eylemKart + surecKart + gfKart + '</div><div>' + haftaKart + ayKart + planKart + odemeKart + esmmKart + gasKart + opKart + '</div></div>';
    E.innerHTML = s;
    odemeDugmeleri();
    hepsi('[data-esmm]').forEach(function (bt) { bt.onclick = async function () {
      var no = prompt('e-SMM numarası:', ''); if (!no) return;
      try { await Api.cagir('odemeKaydet', { odeme: { odeme_id: bt.dataset.esmm, esmm_no: no, esmm_tarihi: bugun() } }); bildir('e-SMM kaydedildi.'); yonlendir(); } catch (e) { hata(e); } }; });
    hepsi('[data-gun]').forEach(function (bt) { bt.onclick = function () {
      var g = b.hafta[+bt.dataset.gun], dt = el('#gun-detay'), t = tarihNesne(g.gun);
      var acik = bt.classList.contains('secili');
      hepsi('[data-gun]').forEach(function (x) { x.classList.remove('secili'); });
      if (acik) { dt.innerHTML = ''; return; }
      bt.classList.add('secili');
      dt.innerHTML = '<h3>' + h(GUN_TAM[t.getDay()] + ', ' + t.getDate() + ' ' + AY_TAM[t.getMonth()]) + '</h3>' + (g.seanslar && g.seanslar.length ? g.seanslar.map(function (x) {
        return '<a class="satir bag" href="#/seans/' + h(x.seans_id) + '"><div class="ana"><b>' + h(saat(x.tarih_saat)) + ' · ' + h(x.danisan_ad || x.tur) + '</b><span class="kucuk">' + h(x.tur) + (x.urun ? ' · ' + h(x.urun) : '') + ' · ' + h(x.yontem) + '</span></div>' + durumEtiketi(x.durum) + '</a>';
      }).join('') : '<p class="bos">Bu gün seans yok.</p>');
    }; });
    hepsi('[data-kaydir]').forEach(function (x) { x.onclick = function (ev) { ev.preventDefault(); var hedef = document.getElementById(x.dataset.kaydir); if (hedef) hedef.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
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
        var altSatir = p ? (p.ad || p.urun_kodu) : d.tur;
        var bilgi = [];
        if (d.durum !== 'Aktif') bilgi.push(durumEtiketi(d.durum));
        if (p) bilgi.push('<span class="etiket">' + h(p.urun_kodu) + '</span>');
        if (sonraki) bilgi.push('<span>' + IK.takvim + h(tarih(sonraki.tarih_saat, true)) + '</span>');
        else if (p) bilgi.push('<span>' + IK.takvim + 'Planlanmadı</span>');
        if (d.alti18 === 'E') bilgi.push('<span class="etiket altin">18 yaş altı</span>');
        var hak = p ? sayi(p.seans_hakki) : 0, kul = p ? sayi(p.kullanilan) : 0;
        return '<a class="kisi-kart" href="#/danisan/' + h(d.danisan_id) + '"><span class="avatar ' + avatarSinif(d.ad_soyad) + '">' + h(basHarf(d.ad_soyad)) + '</span><div class="ana"><b>' + h(d.ad_soyad) + '</b><span class="kucuk">' + h(altSatir) + '</span>' +
          '<div class="alt-bilgi">' + bilgi.join('') + '</div></div>' +
          (p ? halka(hak ? kul / hak : 0, 54, 5, '<b style="font-size:.85rem">' + kul + '/' + hak + '</b>', { etiket: hak + ' seansın ' + kul + ' tanesi yapıldı' }) : '') + '</a>';
      }).join('') : '<div class="kart"><p class="bos">Bu durumda kayıt yok.</p></div>';
    }
    var say = {}; r.Danisanlar.forEach(function (d) { say[d.durum] = (say[d.durum] || 0) + 1; });
    E.innerHTML = '<div class="sayfa-bas"><h1>Danışanlar</h1><a class="dugme kucuk-d" href="#/danisan-form">' + IK.arti + 'Yeni</a></div>' +
      '<label class="arama">' + IK.arama + '<input id="ara" type="search" placeholder="Ad, e-posta, telefon ara" aria-label="Danışan ara"></label>' +
      '<div class="sekmeler" role="tablist">' + ['Aktif', 'Aday', 'Mezun', 'Pasif', 'Tümü'].map(function (d) { var n = d === 'Tümü' ? r.Danisanlar.length : (say[d] || 0); return '<button class="cip' + (d === filtreDurum ? ' secili' : '') + '" role="tab" data-d="' + d + '">' + d + ' · ' + n + '</button>'; }).join('') + '</div>' +
      '<details class="lejant"><summary>Bu durumlar ne demek?</summary><dl>' +
        '<div><dt>Aday</dt><dd>Tanışma ya da kimya görüşmesi aşamasında; henüz başlamış bir programı yok. Yeni kayıt bu durumla açılır.</dd></div>' +
        '<div><dt>Aktif</dt><dd>Süren bir programı var. Program başlatılınca kendiliğinden Aktif olur.</dd></div>' +
        '<div><dt>Mezun</dt><dd>Programını tamamladı. Son açık programı "Tamamlandı" yapılınca kendiliğinden Mezun olur; takip seansı (B2) bu duruma açıktır.</dd></div>' +
        '<div><dt>Pasif</dt><dd>Başlamadan ayrıldı, programı iptal edildi ya da süresi doldu.</dd></div></dl></details>' +
      '<div class="bolum-bas"><span class="goz">Bireysel</span><span class="kucuk">A-Z</span></div><div id="liste"></div>' +
      '<div class="bolum-bas"><span class="goz">Kurumlar</span><a class="kucuk" href="#/kurum-form">+ Yeni kurum</a></div>' + (r.Kurumlar.length ? r.Kurumlar.map(function (k) {
        var n = r.Programlar.filter(function (p) { return p.kurum_id === k.kurum_id && p.durum === 'Aktif'; }).length;
        return '<a class="kisi-kart" href="#/kurum/' + h(k.kurum_id) + '"><span class="avatar">' + h(basHarf(k.ad)) + '</span><div class="ana"><b>' + h(k.ad) + '</b><span class="kucuk">' + h(k.tur) + ' · ' + n + ' aktif program</span></div><span class="kucuk">' + IK.ok + '</span></a>';
      }).join('') : '<div class="kart"><p class="bos">Kurum yok.</p></div>');
    el('#ara').oninput = ciz;
    hepsi('[data-d]').forEach(function (b) { b.onclick = function () { filtreDurum = b.dataset.d; hepsi('[data-d]').forEach(function (x) { x.classList.toggle('secili', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); ciz(); }; });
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
      '<div class="kart" id="kurum-alani"><h2>Kurum alanı</h2><p class="kucuk">Kurum yetkilisi takvimi, katılım oranını, toplu ön-son sonuçlarını, ödeme planını ve sizin yayınladığınız belgeleri görür. Bireysel seans içeriği görünmez; KY1 hedefleri yalnızca yönetici izin verirse görünür. Antrenör yalnızca kendisine atanan Antrenör Gözlem Kartı\'nı doldurur.</p><div id="ka-icerik"><p class="kucuk">Yükleniyor…</p></div></div>' +
      (prog.length ? '<div class="kart" id="kurum-rapor"><h2>Ön-son raporu</h2><label>Program</label><select id="kr-prog">' + prog.map(function (p) { return '<option value="' + h(p.program_id) + '">' + h(p.urun_kodu + (p.ad ? ' · ' + p.ad : '') + ' · ' + p.durum) + '</option>'; }).join('') + '</select><div id="kr-sonuc"></div></div>' : '') +
      '<div class="kart"><h2>Katılımcılar</h2>' + (uyeler.length ? uyeler.map(function (d) {
        return '<a class="satir" style="text-decoration:none;color:inherit" href="#/danisan/' + h(d.danisan_id) + '"><div class="ana"><b>' + h(d.ad_soyad) + '</b><span class="kucuk">' + h(d.meslek_rol) + '</span></div>' + durumEtiketi(d.durum) + '</a>';
      }).join('') : '<div class="bos">Katılımcı yok.</div>') + '</div>';
    programDugmeleri();
    async function kaCiz() {
      try {
        var a = await Api.cagir('kurumAlani', { kurum_id: k.kurum_id });
        el('#ka-icerik').innerHTML = (a.kullanicilar.length ? a.kullanicilar.map(function (u) {
            return '<div class="satir"><div class="ana"><b>' + h((u.ad ? u.ad + ' · ' : '') + u.eposta) + '</b><span class="kucuk">' + h(u.rol === 'Kurum' ? 'Kurum yetkilisi' : 'Antrenör') + ' · ' + (u.aktif === 'E' ? (u.son_giris ? 'son giriş ' + tarih(u.son_giris, true) : 'henüz giriş yapmadı') : 'erişim kapalı') + '</span></div>' +
              (u.aktif === 'E' ? '<button type="button" class="kucuk-d ikincil" data-kak="' + h(u.kullanici_id) + '">Erişimi kapat</button>' : '') + '</div>';
          }).join('') : '<p class="bos">Henüz davet edilen yok.</p>') +
          '<form id="ka-davet" class="form-ata"><div class="iki"><div><label>Rol</label><select name="rol"><option value="Kurum">Kurum yetkilisi</option><option value="Antrenör">Antrenör</option></select></div><div><label>Ad</label><input name="ad" value="' + h(k.yetkili_ad || '') + '"></div></div>' +
          '<label>E-posta</label><input name="eposta" type="email" value="' + h(k.yetkili_eposta || '') + '" required><div class="dugmeler"><button type="submit">Davet et</button></div></form>' +
          (a.belgeler.length ? '<h3>Kurum belgeleri</h3>' + a.belgeler.map(function (b) {
            return '<div class="satir"><div class="ana"><b>' + h(b.ad) + '</b><span class="kucuk">' + h(tarih(b.tarih)) + '</span></div><label class="anahtar"><input type="checkbox" data-kbp="' + h(b.belge_id) + '"' + (b.portalda === 'E' ? ' checked' : '') + '> Kurum alanında göster</label></div>';
          }).join('') : '<p class="kucuk">Ön-son raporu PDF\'leri burada listelenir; "Kurum alanında göster" ile kuruma açılır.</p>');
        var f = el('#ka-davet');
        f.rol.onchange = function () { if (f.rol.value === 'Antrenör') { f.ad.value = ''; f.eposta.value = ''; } else { f.ad.value = k.yetkili_ad || ''; f.eposta.value = k.yetkili_eposta || ''; } };
        f.onsubmit = async function (ev) { ev.preventDefault(); var v = formVeri(f); v.kurum_id = k.kurum_id;
          try { var r = await Api.cagir('kurumDavet', v); bildir(r.eposta_gitti ? 'Davet e-postası gönderildi.' : 'Hesap açıldı; e-posta gönderilemedi.'); kaCiz(); } catch (e) { hata(e); } };
        hepsi('[data-kak]').forEach(function (b) { b.onclick = async function () { if (!confirm('Bu kişinin kurum alanına erişimi kapatılsın mı?')) return; try { await Api.cagir('kurumErisimKapat', { kullanici_id: b.dataset.kak, kurum_id: k.kurum_id }); kaCiz(); } catch (e) { hata(e); } }; });
        hepsi('[data-kbp]').forEach(function (b) { b.onchange = async function () { try { await Api.cagir('belgePortal', { belge_id: b.dataset.kbp, portalda: b.checked }); bildir(b.checked ? 'Belge kurum alanında.' : 'Belge kurum alanından kaldırıldı.'); } catch (e) { hata(e); b.checked = !b.checked; } }; });
      } catch (e) { el('#ka-icerik').innerHTML = '<p class="kucuk">' + h(e.message) + '</p>'; }
    }
    kaCiz();
    var krs = el('#kr-prog');
    async function krCiz() {
      try {
        var rr = await Api.cagir('kurumRaporu', { program_id: krs.value });
        el('#kr-sonuc').innerHTML = '<p class="kucuk">' + rr.katilimci + ' katılımcı · ' + rr.yapilan_seans + ' / ' + h(rr.program.seans_hakki) + ' oturum' + (rr.katilim_orani !== null ? ' · katılım %' + rr.katilim_orani : '') + '. Kişi bazında sonuç gösterilmez; ' + rr.alt_sinir + '\'ten az kişinin ölçüldüğü alan gizlenir.</p>' +
          (rr.araclar.length ? rr.araclar.map(function (a) {
            var gor = a.alanlar.filter(function (x) { return !x.gizli; });
            return '<h3>' + h(a.arac) + '</h3>' + (gor.length ? grupluGrafik(gor.map(function (x) { return { alan: x.alan, 'Ön': x.on, 'Son': x.son }; }), ['Ön', 'Son']) : '') +
              (a.alanlar.some(function (x) { return x.gizli; }) ? '<p class="kucuk">Gizlenen alan: ' + h(a.alanlar.filter(function (x) { return x.gizli; }).map(function (x) { return x.alan; }).join(', ')) + '</p>' : '');
          }).join('') : '<p class="bos">Bu program için ölçüm yok. Ölçümler katılımcı formlarından ya da Olcumler sayfasından gelir.</p>') +
          '<label>Değerlendirme metni (isteğe bağlı)</label><textarea id="kr-metin" rows="5"></textarea><div class="dugmeler"><button type="button" id="kr-pdf">PDF oluştur</button></div><div id="kr-pdf-sonuc"></div>';
        grafikIpucuBagla('#kurum-rapor');
        el('#kr-pdf').onclick = async function () {
          try { var p2 = await Api.cagir('raporPdf', { tur: 'kurum', program_id: krs.value, metin: el('#kr-metin').value }); el('#kr-pdf-sonuc').innerHTML = '<p class="kucuk">Kaydedildi: <a target="_blank" rel="noopener" href="' + h(p2.url) + '">' + h(p2.ad) + '</a> (Drive › NOTISELF_VERI › KURUMLAR). Kuruma göndermeden önce kontrol edin.</p>'; } catch (e) { hata(e); } };
      } catch (e) { hata(e); }
    }
    if (krs) { krs.onchange = krCiz; krCiz(); }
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
      '<div class="iki"><div><label>Kime</label><select name="hedef_rol"><option value="Danışan">Danışan</option>' + (veliVar ? '<option value="Veli">Veli</option>' : '') + '<option value="Antrenör">Antrenör (kurumdaki)</option><option value="Koç">Ben dolduracağım</option></select></div><div><label>Son tarih</label><input type="date" name="son_tarih"></div></div>' +
      '<div id="fa-asama" hidden><label>Aşama</label><select name="asama"><option>Ön</option><option>Ara</option><option>Son</option></select></div>' +
      '<label class="satir-onay"><input type="checkbox" name="bildir" checked> E-postayla haber ver</label><div class="dugmeler"><button type="submit">Formu gönder</button></div></form>';
    var gorevler = P.gorevler.length ? P.gorevler.slice().reverse().map(function (g) {
      var alt = [g.hedef_rol, g.durum === 'Tamamlandı' ? 'gönderildi ' + tarih(g.gonderim, true) : (g.son_tarih ? 'son tarih ' + tarih(g.son_tarih) : 'bekliyor'), g.paylasim === 'E' ? 'veliyle paylaşıldı' : ''].filter(Boolean).join(', ');
      return '<div class="gorev"><div class="satir"><div class="ana"><b>' + h(g.baslik) + '</b><span class="kucuk">' + h(alt) + '</span></div>' +
        (g.durum === 'Tamamlandı' ? (g.okundu !== 'E' ? '<span class="etiket altin">yeni</span>' : '') + '<button class="kucuk-d" data-yanit="' + h(g.gorev_id) + '">Yanıtı aç</button>' : (g.hedef_rol === 'Koç' ? '<a class="dugme kucuk-d" href="#/p-form/' + h(g.gorev_id) + '">Doldur</a>' : '<span class="etiket">Bekliyor</span>') + '<button class="kucuk-d ikincil" data-giptal="' + h(g.gorev_id) + '">İptal</button>') +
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
      var hedefAyarla = function () { var o = fa.form_kodu.selectedOptions[0]; if (o) Array.prototype.forEach.call(fa.hedef_rol.options, function (x) { if (x.value === o.dataset.hedef) fa.hedef_rol.value = x.value; }); el('#fa-asama').hidden = ['YC', 'YCS', 'EG'].indexOf(fa.form_kodu.value) === -1; };
      fa.form_kodu.onchange = hedefAyarla; hedefAyarla();
      fa.onsubmit = async function (ev) { ev.preventDefault();
        var v = formVeri(fa); v.danisan_id = id; v.bildir = fa.bildir.checked; if (['YC', 'YCS', 'EG'].indexOf(v.form_kodu) === -1) delete v.asama;
        try { var r = await Api.cagir('formAta', v); if (v.hedef_rol === 'Koç') { location.hash = '#/p-form/' + r.gorev.gorev_id; return; } bildir(r.eposta_gitti ? 'Form gönderildi ve e-postayla haber verildi.' : r.portal_kullanicisi_var ? 'Form gönderildi.' : 'Form hazır; kişi davet edilince görecek.'); EKRANLAR.danisan(id); } catch (e) { hata(e); } };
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
        var ek = {};
        if (s.value === 'İptal') {
          try {
            var f = await Api.cagir('feshOnizle', { program_id: s.dataset.pd });
            if (f.kullanilan > 0 && !f.neden) ek.kesintisiz = confirm('Kesintisiz fesih mi?\n\nKoç sonlandırdıysa, danışan başka uzmana yönlendirildiyse ya da belgeli sağlık nedeni varsa Tamam\'a basın. Danışan kendi isteğiyle ayrılıyorsa İptal\'e basın.');
            if (ek.kesintisiz) f = await Api.cagir('feshOnizle', { program_id: s.dataset.pd, kesintisiz: true });
            var metin = 'Program iptal edilsin mi?\n\n' + f.kullanilan + '/' + f.seans_hakki + ' seans yapıldı · seans bedeli ' + para(f.birim) + '\nÖdenen ' + para(f.odenen) + ' · yapılan seansların bedeli ' + para(f.kullanilan_bedel) +
              '\nHizmet kesintisi ' + para(f.kesinti) + (f.neden ? ' (' + f.neden + ')' : '') + '\n\n' + (f.iade ? 'İade: ' + para(f.iade) + ' (14 gün içinde)' : f.fark ? 'Danışandan istenecek fark: ' + para(f.fark) : 'İade ya da fark yok.') +
              '\n\nBekleyen taksitler iptal edilir.';
            if (!confirm(metin)) { s.value = ''; return; }
          } catch (e) { if (!confirm('Fesih hesabı alınamadı. Yine de iptal edilsin mi?')) { s.value = ''; return; } }
        }
        try { var r = await Api.cagir('programDurum', Object.assign({ program_id: s.dataset.pd, durum: s.value, not: not }, ek)); bildir(r && r.fesih && r.fesih.iade ? 'Program iptal edildi; iade ödemelere eklendi.' : 'Program: ' + s.value); yonlendir(); } catch (e) { hata(e); s.value = ''; }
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
    var prog0 = aktifler[0];
    var eTamam = k.eylemler.filter(function (e) { return e.durum === 'Tamamlandı'; }).length;
    var oOdendi = k.odemeler.filter(function (o) { return o.durum === 'Ödendi'; }).length;
    var seansSay = prog0 ? (sayi(prog0.kullanilan) + '/' + sayi(prog0.seans_hakki)) : String(k.seanslar.filter(function (x) { return x.durum === 'Yapıldı'; }).length);
    var eylemCubugu = '<section class="profil-kart"><div class="profil-ust"><span class="avatar">' + h(basHarf(d.ad_soyad)) + '</span><div><h1>' + h(d.ad_soyad) + '</h1>' +
      '<p>' + h([prog0 ? (prog0.ad || prog0.urun_kodu) : d.tur, d.meslek_rol].filter(Boolean).join(' · ')) + '</p></div></div>' +
      '<div class="profil-say"><div><span>Seans</span><b>' + h(seansSay) + '</b></div><div><span>Eylem</span><b>' + eTamam + '/' + k.eylemler.length + '</b></div><div><span>Ödeme</span><b>' + oOdendi + '/' + k.odemeler.length + '</b></div></div>' +
      ilerleme +
      '<div class="iki-dugme"><button class="altin" id="ec-seans">Seans planla</button>' + (tel ? '<button class="seffaf" id="wa-serbest">WhatsApp</button>' : '<a class="dugme seffaf" href="#/program-yeni?d=' + h(id) + '">Program / teklif</a>') + '</div>' +
      '<div class="profil-kisa">' + (tel ? '<a href="#/program-yeni?d=' + h(id) + '">Program</a>' : '') + (arama ? '<a href="tel:' + h(arama) + '">' + 'Ara</a>' : '') + '<a href="#/danisan-form/' + h(id) + '">Düzenle</a></div></section>' +
      '<form id="wa-form" class="kart" hidden><label>' + (veliMi ? 'Veliye WhatsApp mesajı' : 'WhatsApp mesajı') + '</label><textarea name="metin" rows="3">Merhaba ' + h(veliMi ? (k.veli.ad_soyad || '').split(' ')[0] : (d.hitap || d.ad_soyad.split(' ')[0])) + ', </textarea>' +
      '<div class="dugmeler"><button class="wa" type="submit">WhatsApp\'ı aç</button><button class="ikincil" type="button" id="wa-iptal">Vazgeç</button></div></form>';
    var s = eylemCubugu + '<div class="kart">' + durumEtiketi(d.durum) + ' <span class="etiket">' + h(d.tur) + '</span>' + (d.segment ? ' <span class="etiket">Segment ' + h(d.segment) + '</span>' : '') +
      (d.alti18 === 'E' ? ' <span class="etiket altin">18 yaş altı</span>' : '') +
      '<p class="kucuk">' + (d.meslek_rol ? h(d.meslek_rol) + '<br>' : '') + (d.telefon ? '<a href="tel:' + h(d.telefon) + '">' + h(d.telefon) + '</a> · ' : '') + (d.eposta ? '<a href="mailto:' + h(d.eposta) + '">' + h(d.eposta) + '</a>' : '') +
      (k.veli ? '<br>Veli: ' + h(k.veli.ad_soyad) + ' · <a href="tel:' + h(k.veli.telefon) + '">' + h(k.veli.telefon) + '</a>' : '') + (k.kurum ? '<br>Kurum: <a href="#/kurum/' + h(k.kurum.kurum_id) + '">' + h(k.kurum.ad) + '</a>' : '') + '</p>' +
      (d.kisa_not ? '<p class="kucuk">' + h(d.kisa_not) + '</p>' : '') +
      (k.saglik_var ? '<div class="dugmeler"><button class="ikincil" id="saglik">Sağlık yanıtları</button></div>' : '') + '<div id="saglik-alan"></div></div>';
    s += surecKarti(k.surec, id) + (k.surec ? otopilotKarti(k.otopilot) : '');
    s += onKesifKarti(k.on_kesif);
    s += '<div class="kart"><h2>Programlar</h2>' + (k.programlar.length ? k.programlar.map(programSatiri).join('') : '<div class="bos">Program yok. Yeni danışana tek seans satılmaz; tek seans isteyene KH1 önerilir.</div>') + teklifBolumu(k.teklif) +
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
    s += hedefKarti(k.hedefler, aktifler.length > 0 || (k.hedefler && k.hedefler.hedefler.length > 0)) + nabizKarti(k.nabiz) + gucKarti(k, d) + gunlukKarti(k.gunluk);
    s += '<div class="kart"><h2>Ödemeler</h2>' + (k.odemeler.length ? k.odemeler.map(odemeSatiri).join('') : '<div class="bos">Ödeme planı yok.</div>') + '</div>';
    s += olcumKarti(k.olcumler);
    if (k.portal) s += portalKarti(k, d, id);
    s += kaynakKarti(k.kaynaklar) + kitapKarti(d);
    s += '<div class="kart yz-kart" id="yz-rapor-kart"><h2>Rapor taslağı</h2><p class="kucuk">Yapay zekâ seans notları, eylemler, formlar ve ölçümlerden taslak hazırlar; tekrarlayan temaları da gösterir. Paylaşmadan önce düzenleyin.</p>' +
      '<div class="dugmeler"><button type="button" class="ikincil kucuk-d" data-yzr="Aylık">Yapay zekâ: aylık taslak</button><button type="button" class="ikincil kucuk-d" data-yzr="Ara">Yapay zekâ: ara değerlendirme</button></div><div id="yz-rapor"></div>' +
      '<details id="pdf-det"><summary>PDF rapor oluştur</summary><label>Başlık</label><select id="pdf-baslik"><option>Aylık İlerleme Raporu</option><option>Ara Değerlendirme Raporu</option><option>Süreç Sonu Raporu</option></select>' +
      '<label>Değerlendirme metni (taslağı buraya alıp düzenleyin)</label><textarea id="pdf-metin" rows="8"></textarea><p class="kucuk">PDF; program, seans, eylem sayıları ve ölçümlerle birlikte danışanın Drive klasörüne kaydedilir ve Belgeler\'e eklenir. Danışan alanında görünmesi için Belgeler\'de "Portalda göster"i açın.</p>' +
      '<div class="dugmeler"><button type="button" id="pdf-olustur">PDF oluştur</button></div><div id="pdf-sonuc"></div></details></div>';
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
    if (k.surec) { surecBagla(k.surec, id); otopilotBagla(id); }
    hedefBagla(k.hedefler, id); kaynakBagla(id, d); teklifBagla(id); gucBagla(id); kitapBagla(id); faturaBagla();
    grafikIpucuBagla();
    var po = el('#pdf-olustur'); if (po) po.onclick = async function () {
      try { var r = await Api.cagir('raporPdf', { tur: 'danisan', danisan_id: id, baslik: el('#pdf-baslik').value, metin: el('#pdf-metin').value });
        el('#pdf-sonuc').innerHTML = '<p class="kucuk">Kaydedildi: <a target="_blank" rel="noopener" href="' + h(r.url) + '">' + h(r.ad) + '</a>. Belgeler listesinde de görünür.</p>'; bildir('PDF rapor oluşturuldu.');
      } catch (e) { hata(e); } };
    hepsi('[data-yzr]').forEach(function (b) { b.onclick = async function () {
      try { var c = await Api.cagir('yzRapor', { danisan_id: id, tur: b.dataset.yzr }); el('#yz-rapor').innerHTML = yzMetin(c.metin) + yzAlt(c) + '<div class="dugmeler"><button type="button" class="ikincil kucuk-d" id="yz-pdfe">PDF metnine al</button><button type="button" class="ikincil kucuk-d" id="yz-kopya">Metni kopyala</button></div>';
        el('#yz-kopya').onclick = function () { try { navigator.clipboard.writeText(c.metin); bildir('Kopyalandı.'); } catch (e) { bildir('Kopyalanamadı.'); } };
        el('#yz-pdfe').onclick = function () { var m = String(c.metin).split(/\n\s*KOÇ İÇİN NOT:/)[0].trim(); el('#pdf-metin').value = m; el('#pdf-baslik').value = b.dataset.yzr === 'Ara' ? 'Ara Değerlendirme Raporu' : 'Aylık İlerleme Raporu'; el('#pdf-det').open = true; el('#pdf-det').scrollIntoView({ behavior: 'smooth', block: 'start' }); bildir('"Koç için not" bölümü PDF\'e alınmadı.'); };
      } catch (e) { hata(e); } }; });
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
    var sayisal = /^\d+$/.test(String(o.taksit_no));
    if (o.durum === 'İade bekliyor') return '<div class="satir"><div class="ana"><b>İade · ' + h(tarih(o.vade)) + ' tarihine kadar</b><span class="kucuk">Erken fesih</span></div><span class="para">' + para(-sayi(o.tahsil_edilecek)) + '</span>' + durumEtiketi(o.durum) +
      '<button class="kucuk-d ikincil" data-iade="' + h(o.odeme_id) + '">İade edildi</button></div>';
    return '<div class="satir"><div class="ana"><b>' + (sayisal ? h(o.taksit_no) + '. taksit' : h(o.taksit_no)) + ' · ' + h(tarih(o.vade)) + '</b><span class="kucuk">' + (o.esmm_no ? 'e-SMM ' + h(o.esmm_no) + ' · ' : '') +
      (o.tahsil_tarihi ? 'tahsil ' + h(tarih(o.tahsil_tarihi)) : '') + (sayi(o.stopaj) ? ' · stopaj ' + para(o.stopaj) : '') + h(bildirimAlt(o)) + '</span></div><span class="para">' + para(o.tahsil_edilecek) + '</span>' + durumEtiketi(o.durum) +
      (o.durum === 'Bildirildi' ? bildirimDugmeleri(o) : o.durum !== 'Ödendi' && o.durum !== 'İptal' ? '<button class="kucuk-d ikincil" data-od="' + h(o.odeme_id) + '">Ödendi</button>' : faturaDugmesi(o)) + '</div>';
  }
  // Danışanın "Ödedim" bildirimi: dekont, onay, geri al
  function bildirimDugmeleri(o) {
    return (o.dekont_dosya_id ? '<button class="kucuk-d ikincil" data-dek="' + h(o.odeme_id) + '">Dekont</button>' : '') +
      '<button class="kucuk-d" data-od="' + h(o.odeme_id) + '">Onayla</button><button class="kucuk-d ikincil" data-ogeri="' + h(o.odeme_id) + '">Geri al</button>';
  }
  function bildirimAlt(o) { return o.durum === 'Bildirildi' ? 'danışan ' + tarih(o.bildirim_tarihi, true) + ' ödediğini bildirdi' + (o.bildirim_notu ? ' (“' + o.bildirim_notu + '”)' : '') + (o.dekont_dosya_id ? ', dekont ekli' : '') : ''; }
  function odemeDugmeleri() {
    hepsi('[data-iade]').forEach(function (b) { b.onclick = async function () {
      if (!confirm('İade yapıldı olarak işaretlensin mi?')) return;
      try { await Api.cagir('odemeKaydet', { odeme: { odeme_id: b.dataset.iade, durum: 'İade edildi' } }); bildir('İade işlendi.'); yonlendir(); } catch (e) { hata(e); } }; });
    hepsi('[data-dek]').forEach(function (b) { b.onclick = function () { dosyaIndir('dekontIndir', { odeme_id: b.dataset.dek }); }; });
    hepsi('[data-ogeri]').forEach(function (b) { b.onclick = async function () {
      if (!confirm('Bildirim geri alınsın mı? Ödeme yeniden "Bekliyor" olur; danışana ayrıca haber vermen gerekir.')) return;
      try { await Api.cagir('odemeKaydet', { odeme: { odeme_id: b.dataset.ogeri, durum: 'Bekliyor' } }); bildir('Bildirim geri alındı.'); yonlendir(); } catch (e) { hata(e); } }; });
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

  // ---------------- Seans akışı (Zafer'in Kimya / Keşif / Gelişim şablonları, 5 enerji, çalışma tercihleri, sporcu keşif rehberi) ----------------
  var AKIS_TUR = { 'Kimya': 'KIMYA', 'Keşif': 'KESIF' };
  function metinHtml(m) { return h(m || '').split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join(''); }
  function akisCiz(kap, o) {
    var R = S.teknik && S.teknik.rehber; if (!kap || !R) { if (kap) kap.innerHTML = ''; return; }
    var d = o.d, p = o.p, t = o.t;
    var sporcu = !!d && (d.tur === 'Sporcu' || d.alti18 === 'E' || (p && (p.urun_kodu === 'B1' || p.urun_kodu === 'G1')));
    var ilkAd = d ? String(d.hitap || d.ad_soyad || '').split(' ')[0] : 'Danışan';
    var veliAd = o.veli ? String(o.veli.ad_soyad || '').split(' ')[0] : 'anne/baba';
    var yerlestir = function (m) { return String(m || '').replace(/\[Sporcunun İsmi\]|\[Danışan\]/g, ilkAd).replace(/\[Anne\/Baba İsmi\]/g, veliAd).replace(/\[Koç\]/g, (S.ayar.KOC_ADI || 'Zafer').split(' ')[0]); };
    var tur = t.akis_tur || AKIS_TUR[o.s.tur] || 'GELISIM';
    var akis = R.akislar[tur];
    var en = R.enerji.filter(function (e) { return e.kod === t.enerji; })[0];
    var terc = R.tercihler.filter(function (x) { return d && d[x.kod]; });
    var bolum = '';
    var adimHtml = akis.adimlar.map(function (a, i) {
      if (a.sporcu && !sporcu) return '';
      var bas = a.bolum !== bolum ? '<h3 class="akis-bolum">' + h(a.bolum) + '</h3>' : ''; bolum = a.bolum;
      var yapildi = t.akis.indexOf(tur + i) !== -1;
      var ic = metinHtml(yerlestir(a.metin)) + (a.ipucu ? '<p class="kucuk akis-ipucu">' + h(a.ipucu) + '</p>' : '');
      if (a.tur === 'tercih') ic += '<div class="tercih-form">' + R.tercihler.map(function (x) {
        return '<label>' + h(x.soru) + '</label><p class="kucuk">' + h(x.aciklama) + '</p><div class="cipler">' + x.secenekler.map(function (v) { return '<button type="button" class="cip' + (d && d[x.kod] === v ? ' secili' : '') + '" data-terc="' + h(x.kod) + '" data-v="' + h(v) + '">' + h(v) + '</button>'; }).join('') + '</div>';
      }).join('') + '</div>';
      if (tur === 'GELISIM' && a.tur === 'konu' && akis.gundem_teknik) ic += '<details><summary class="kucuk">Gündeme göre tekniklerin (Gelişim şablonu)</summary>' + Object.keys(akis.gundem_teknik).map(function (g) { return '<p class="kucuk"><b>' + h(g) + ':</b> ' + h(akis.gundem_teknik[g].join(', ')) + '</p>'; }).join('') + '</details>';
      return bas + '<div class="akis-adim' + (yapildi ? ' tamam' : '') + '"><button type="button" class="akis-kutu" data-akis="' + h(tur + i) + '" aria-label="' + h(a.baslik) + ' tamamlandı" aria-pressed="' + yapildi + '"></button><details><summary>' + h(a.baslik) + (a.sporcu ? ' <span class="etiket">sporcu ve veli</span>' : '') + '</summary>' + ic + '</details></div>';
    }).join('');
    var sk = sporcu && R.sporcu_kesif ? '<details class="sporcu-rehber"><summary><b>Sporcu keşif rehberi</b> <span class="kucuk">sorular, olası yanıtlar ve stratejiler</span></summary>' + R.sporcu_kesif.map(function (f, fi) {
      return '<h3 class="akis-bolum">' + h(f.faz) + '</h3>' + (f.yonerge ? '<p class="kucuk">' + h(f.yonerge) + '</p>' : '') + (f.soz ? '<blockquote>' + h(yerlestir(f.soz)) + '</blockquote>' : '') +
        f.yanitlar.map(function (y, yi) { return '<details class="yanit"><summary>' + h(yerlestir(y.yanit)) + '</summary>' + metinHtml(yerlestir(y.strateji)) + '</details>'; }).join('');
    }).join('') + '</details>' : '';
    kap.innerHTML = '<div class="kart akis-kart"><div class="akis-ust"><h2>Seans akışı</h2><div class="cipler">' + [['KIMYA', 'Kimya'], ['KESIF', 'Keşif'], ['GELISIM', 'Gelişim']].map(function (x) { return '<button type="button" class="cip' + (tur === x[0] ? ' secili' : '') + '" data-aktur="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      (terc.length ? '<p class="tercihler">' + terc.map(function (x) { return '<span class="etiket">' + h(x.soru.replace(/\?$/, '')) + ': ' + h(d[x.kod]) + '</span>'; }).join('') + '</p>' : '') +
      '<label>Danışanın enerjisi</label><div class="cipler">' + R.enerji.map(function (e) { return '<button type="button" class="cip' + (t.enerji === e.kod ? ' secili' : '') + '" data-enerji="' + e.kod + '" title="' + h(e.belirti) + '">' + h(e.ad) + '</button>'; }).join('') + '</div>' +
      (en ? '<div class="enerji-kart"><p class="kucuk">' + h(en.alt) + ' · ' + h(en.belirti) + '</p><p><b>İlk müdahale:</b> ' + h(en.mudahale) + '</p><p><b>Araç:</b> ' + h(en.arac) + '</p><p class="soru">“' + h(sporcu ? en.soru_sporcu : en.soru) + '”</p>' + (en.durum ? '<details><summary class="kucuk">Durum notu</summary><p class="kucuk">' + h(en.durum) + '</p></details>' : '') + '</div>' : '') +
      (akis.not ? '<p class="kucuk akis-ipucu">' + h(akis.not) + '</p>' : '') + adimHtml + sk + '</div>';
    hepsi('[data-aktur]', kap).forEach(function (b) { b.onclick = function () { t.akis_tur = b.dataset.aktur; o.kaydet(); akisCiz(kap, o); }; });
    hepsi('[data-enerji]', kap).forEach(function (b) { b.onclick = function () { t.enerji = t.enerji === b.dataset.enerji ? '' : b.dataset.enerji; o.kaydet(); akisCiz(kap, o); }; });
    hepsi('[data-akis]', kap).forEach(function (b) { b.onclick = function () { var k = b.dataset.akis, i = t.akis.indexOf(k); if (i === -1) t.akis.push(k); else t.akis.splice(i, 1); o.kaydet(); b.setAttribute('aria-pressed', i === -1); b.parentNode.classList.toggle('tamam', i === -1); }; });
    hepsi('[data-terc]', kap).forEach(function (b) { b.onclick = async function () {
      var k = b.dataset.terc, v = d[k] === b.dataset.v ? '' : b.dataset.v, x = {}; x[k] = v;
      try { await Api.cagir('tercihKaydet', { danisan_id: d.danisan_id, tercihler: x }); d[k] = v; bildir('Tercih kaydedildi.'); akisCiz(kap, o); var ac = kap.querySelector('.tercih-form'); if (ac) ac.closest('details').open = true; } catch (e) { hata(e); }
    }; });
  }

  EKRANLAR.seans = async function (id) {
    yukleniyor();
    await baslangicYukle(false);
    var r = await Api.hizli('oku', { sayfalar: ['Seanslar', 'Programlar', 'SeansNotlari', 'Eylemler', 'ProgramUyeleri', 'Katilim', 'Danisanlar', 'Veliler'] }, tazele());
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
      sesli: not.sesli_not_dosya_id || '', not_id: not.not_id || '',
      enerji: not.enerji || '', konu: not.konu || '', hedef: not.hedef || '', puan: not.seans_puani || '', akis: not.akis ? not.akis.split(',') : []
    };
    if (!t.akis) { t.enerji = t.enerji || ''; t.konu = t.konu || ''; t.hedef = t.hedef || ''; t.puan = t.puan || ''; t.akis = []; }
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

    function kulBagla(kap) { hepsi(kap + ' [data-kul]').forEach(function (b) { b.onclick = function () { var k = b.dataset.kul, i = t.kullanilan.indexOf(k); if (i === -1) t.kullanilan.push(k); else t.kullanilan.splice(i, 1); kaydetYerel(); oneriCiz(); aramaCiz(); yolculukCiz(); }; }); }
    function aramaCiz() {
      var a = el('#tk-ara'); if (!a) return;
      var l = teknikAra(a.value, 6);
      el('#tk-sonuc').innerHTML = a.value.trim() ? (l.length ? l.map(function (tk) { return teknikKarti(tk, { kul: t.kullanilan.indexOf(tk.kod) !== -1 }); }).join('') : '<p class="bos">Sonuç yok.</p>') : '';
      kulBagla('#tk-sonuc');
    }
    var yol = null;
    function yolculukCiz() {
      var y = el('#yolculuk'); if (!y || !yol) return;
      var adim = yol.bu_seans || [];
      if (!adim.length) { y.innerHTML = ''; return; }
      y.innerHTML = '<div class="kart yol-kart"><span class="kucuk">Yolculukta bu seans · ' + h(adim[0].asama) + (yol.seans_hakki ? ' · ' + yol.seans_no + '/' + yol.seans_hakki : '') + '</span>' + adim.map(function (a) {
        var eksikF = (a.formlar || []).filter(function (f) { return f.durum !== 'tamam'; });
        return '<b>' + h(a.baslik.replace(/^Seans \d+: /, '')) + (a.devam ? ' (devam)' : '') + '</b><span class="kucuk">' + h(a.belge || '') + (a.kilometre ? ' · hedef: ' + h(a.kilometre) : '') + '</span>' +
          (eksikF.length ? '<span class="kucuk">Form: ' + eksikF.map(function (f) { return h((FORM_KISA[f.kod] || f.kod) + (f.asama ? ' ' + f.asama : '') + (f.durum === 'gonderildi' ? ' (danışanda)' : ' (gönderilmedi)')); }).join(', ') + '</span>' : '') +
          (a.teknik && teknikBul(a.teknik) ? teknikKarti(teknikBul(a.teknik), { kul: t.kullanilan.indexOf(a.teknik) !== -1, not: 'plandaki araç' }) : '');
      }).join('') + '</div>';
      kulBagla('#yolculuk');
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
          return teknikKarti(x.teknik, { sira: i + 1, kul: t.kullanilan.indexOf(x.teknik.kod) !== -1, not: x.teknik.adim, vurgu: i === 0 });
        }).join('');
      } else {
        html += '<div class="bos">Gündem ya da sinyal seçin; öneriler burada görünür.</div>';
      }
      if (!o.kirmizi) {
        var gorunen = o.oneriler.map(function (x) { return x.teknik.kod; });
        var digerKul = t.kullanilan.filter(function (k) { return gorunen.indexOf(k) === -1; });
        if (digerKul.length) html += '<h3>Kullanılanlar</h3>' + digerKul.map(function (k) { return teknikKarti(teknikBul(k), { kul: true }); }).join('');
      }
      el('#oneriler').innerHTML = html;
      el('#not-alan').hidden = !!o.kirmizi;
      var ara = el('#tk-ara'); if (ara) ara.closest('.tk-arama').hidden = !!o.kirmizi;
      kulBagla('#oneriler');
      var kb = el('#kb-adim'); if (kb) kb.oninput = function () { t.kb_adim = kb.value; kaydetYerel(); };
      return o;
    }

    var eylemler = r.Eylemler.filter(function (e) { return e.seans_id === id; });
    E.innerHTML = '<section class="seans-bas"><span class="ust-yazi">' + h([s.sira && p ? 'Seans ' + s.sira + ' / ' + p.seans_hakki : '', tarih(s.tarih_saat, true), s.yontem, s.yer].filter(Boolean).join(' · ')) + '</span>' +
      '<h1>' + h(baslik) + '</h1><div class="cipler"><span class="etiket">' + h(s.tur) + '</span>' + (p ? '<span class="etiket">' + h(p.urun_kodu) + ' · ' + kalan + ' seans kaldı</span>' : '') + durumEtiketi(s.durum) + '</div>' +
      (p && p.gecerlilik_bitis ? '<p class="ust-yazi" style="margin:.5rem 0 0">' + h(p.ad) + ' · bitiş ' + h(tarih(p.gecerlilik_bitis)) + '</p>' : '') +
      '<div class="durum-sec" role="group" aria-label="Seans durumu">' + ['Yapıldı', 'Ertelendi', 'İptal ≥24 saat', 'Bildirimsiz iptal – sayılır'].map(function (x) { return '<button class="kucuk-d' + (s.durum === x ? ' secili' : ' ikincil') + '" data-sd="' + h(x) + '">' + h(x) + '</button>'; }).join('') + '</div>' +
      (d ? '<a class="dugme kucuk-d" href="#/danisan/' + h(d.danisan_id) + '">Danışan kartı</a>' : '') + '</section><div id="yolculuk"></div><div id="akis"></div>' +
      (uyeler.length ? '<div class="kart"><h2>Yoklama</h2>' + uyeler.map(function (m) {
        var dd = r.Danisanlar.filter(function (x) { return x.danisan_id === m.danisan_id; })[0] || {};
        var k = r.Katilim.filter(function (x) { return x.seans_id === id && x.danisan_id === m.danisan_id; })[0];
        return '<div class="satir"><input type="checkbox" style="width:auto" data-kat="' + h(m.danisan_id) + '" data-katid="' + h(k ? k.katilim_id : '') + '"' + (!k || k.katildi === 'E' ? ' checked' : '') + '><div class="ana">' + h(dd.ad_soyad) + ' <span class="kucuk">' + h(m.rol) + '</span></div></div>';
      }).join('') + '<div class="dugmeler"><button class="ikincil kucuk-d" id="yoklama">Yoklamayı kaydet</button><button class="kucuk-d" id="oturum-qr">Oturum QR kodu</button></div><p class="kucuk">QR ile katılımcılar katılımını kendisi işler ve oturumu anonim değerlendirir.</p></div>' : '') +
      '<div class="kart"><h2>Etiketler</h2>' +
      '<label>Profil</label>' + cipGrubu('profil', 'Profil') + '<label>Evre</label>' + cipGrubu('evre', 'Evre') + '<label>Gündem</label>' + cipGrubu('gundem', 'Gündem') +
      '<details id="sin-det"><summary>Sinyal seç (en fazla 3): <span id="sin-ozet"></span></summary>' +
      '<input id="sin-ara" placeholder="Sinyal ara" style="margin:.3rem 0 .5rem"><div id="sinyaller">' + cipGrubu('sinyaller', 'Sinyal', true) + '</div></details>' +
      '<details><summary>Yoğunluk, imgeleme, beden izni</summary><label>Duygusal yoğunluk</label>' + basitCip('yogunluk', ['Düşük', 'Orta', 'Yüksek']) +
      '<label>İmgelemeye yatkın</label>' + basitCip('imgeleme', ['Evet', 'Hayır', 'Bilinmiyor']) + '<label>Beden çalışmasına izin</label>' + basitCip('beden', ['Evet', 'Hayır', 'Sorulmadı']) + '</details>' +
      '<label>Kırmızı bayrak</label><select id="kb">' + '<option value="YOK">Yok</option>' + (S.teknik.kirmizi_bayrak || []).map(function (k) { return '<option value="' + h(k.kod) + '"' + (t.kirmizi === k.kod ? ' selected' : '') + '>' + h(k.kod + ' – ' + k.durum) + '</option>'; }).join('') + '</select></div>' +
      '<h2>Öneriler</h2><div id="oneriler"></div>' +
      '<div class="kart tk-arama"><input id="tk-ara" type="search" placeholder="Kütüphanede ara: teknik, soru, durum" autocomplete="off"><div id="tk-sonuc"></div></div>' +
      (d ? '<div class="kart yz-kart" id="yz-kart" hidden><h2>Yapay zekâ</h2><div class="dugmeler"><button type="button" class="ikincil kucuk-d" id="yz-brifing">Seans öncesi brifing</button><button type="button" class="ikincil kucuk-d" id="yz-derin">Derinleştir</button></div><div id="yz-sonuc"></div></div>' : '') +
      '<div class="kart" id="not-alan"><h2>Not</h2><div class="iki"><div><label>Seansın konusu</label><input id="konu" value="' + h(t.konu) + '" placeholder="Buna bir başlık koysak?"></div><div><label>Seansın hedefi</label><input id="hedef" value="' + h(t.hedef) + '" placeholder="Buradan neyle ayrılmak?"></div></div><label>Kısa not (telefon klavyesindeki mikrofonla dikte edebilirsiniz)</label><textarea id="kisa">' + h(t.kisa_metin) + '</textarea>' +
      '<label>Danışanın farkındalıkları</label><textarea id="fark" style="min-height:60px">' + h(t.farkindaliklar) + '</textarea>' +
      '<label>Seans puanı (danışana göre, 1-10)</label><div class="cipler puan-sec">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<button type="button" class="cip' + (String(t.puan) === String(v) ? ' secili' : '') + '" data-puan="' + v + '">' + v + '</button>'; }).join('') + '</div>' +
      '<div class="dugmeler">' + (d ? '<button type="button" class="kayit" id="ses">● Sesli not kaydet</button>' : '') + '<span class="kucuk" id="ses-durum">' + (t.sesli ? 'Sesli not kaydedildi.' : '') + '</span></div>' +
      (d ? '<div class="dugmeler yz-not" hidden><button type="button" class="ikincil kucuk-d" id="yz-ozet">Özet ve eylem taslağı</button><button type="button" class="ikincil kucuk-d" id="yz-ses"' + (t.sesli ? '' : ' hidden') + '>Sesli notu yazıya çevir</button></div><div id="yz-ozet-sonuc"></div>' : '') + '</div>' +
      '<div class="kart"><h2>Eylemler</h2><div id="eylem-liste">' + (eylemler.length ? eylemler.map(eylemSatiri).join('') : '<div class="bos">Bu seansta eylem yok.</div>') + '</div>' +
      '<details><summary>+ Eylem ekle</summary><form id="ef"><label>Ne yapacak?</label><input name="ne" required>' +
      '<div class="iki"><div><label>Alan</label>' + sec('alan', t.profil === 'TK' ? 'Takım' : 'Profesyonel', ['Profesyonel', 'Kişisel', 'Takım']) + '</div><div><label>Bitiş</label><input name="bitis_tarihi" type="date"></div></div>' +
      '<div class="iki"><div><label>Önem (1-10)</label><input name="onem_1_10" type="number" min="1" max="10"></div><div><label>Neden?</label><input name="neden"></div></div>' +
      '<label>Eğer – o zaman planı</label><input name="eger_o_zaman" placeholder="Eğer … olursa, o zaman … yapacağım.">' +
      '<label>Olası engel</label><input name="engeller"><div class="dugmeler"><button type="submit">Eylemi ekle</button></div></form></details></div>' +
      '<div class="dugmeler yapiskan"><button id="kaydet">Notu kaydet</button>' + (d && p ? '<button class="altin" id="kapanis">Seansı kapat</button>' : '') + (d ? '<button class="wa" id="ozet">Özeti WhatsApp\'ta gönder</button>' : '') + '</div>';

    function sinyalOzet() {
      var adlar = t.sinyaller.map(function (k) { var e = etiketler('Sinyal').filter(function (x) { return x.kod === k; })[0]; return e ? e.etiket : k; });
      el('#sin-ozet').textContent = adlar.length ? adlar.join(' · ') : 'seçilmedi';
    }
    sinyalOzet();
    oneriCiz();
    el('#tk-ara').oninput = aramaCiz;
    if (d && p) Api.hizli('surec', { danisan_id: d.danisan_id, seans_id: id }, function (y) { yol = y; yolculukCiz(); }).then(function (y) { if (y) { yol = y; yolculukCiz(); } }).catch(function () { /* yolculuk şeridi isteğe bağlı */ });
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
    el('#konu').oninput = function () { t.konu = this.value; kaydetYerel(); };
    el('#hedef').oninput = function () { t.hedef = this.value; kaydetYerel(); };
    hepsi('[data-puan]').forEach(function (b) { b.onclick = function () { t.puan = t.puan === b.dataset.puan ? '' : b.dataset.puan; kaydetYerel(); hepsi('[data-puan]').forEach(function (x) { x.classList.toggle('secili', x.dataset.puan === t.puan); }); }; });
    akisCiz(el('#akis'), { s: s, d: d, p: p, t: t, veli: d ? r.Veliler.filter(function (v) { return v.veli_id === d.veli_id; })[0] : null, kaydet: kaydetYerel });
    hepsi('[data-sd]').forEach(function (b) {
      b.onclick = async function () {
        try { var sdr = await Api.cagir('seansDurum', { seans_id: id, durum: b.dataset.sd }); s.durum = b.dataset.sd; bildir('Seans: ' + b.dataset.sd + (sdr && sdr.otopilot && sdr.otopilot.length ? '. Otomatik pilot ' + sdr.otopilot.length + ' form gönderdi.' : '')); hepsi('[data-sd]').forEach(function (x) { x.classList.toggle('ikincil', x !== b); x.classList.toggle('secili', x === b); }); }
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
        kirmizi_bayrak: t.kirmizi, kb_adim: t.kb_adim, enerji: t.enerji, konu: t.konu, hedef: t.hedef, seans_puani: t.puan, akis: t.akis.join(',') } });
      t.not_id = n.not_id; localStorage.removeItem(anahtar);
      return n;
    }
    el('#kaydet').onclick = async function () {
      var b = this; b.disabled = true;
      try { await notuKaydet(); bildir(t.kirmizi !== 'YOK' ? 'Protokol kaydı tutuldu (not yapay zekâya gitmez).' : 'Not kaydedildi.'); } catch (e) { hata(e); } finally { b.disabled = false; }
    };
    if (d) yzDurumAl().then(function (yz) {
      var kart = el('#yz-kart'), nt = el('.yz-not');
      if (!kart) return;
      if (!yz.hazir) { kart.hidden = false; kart.innerHTML = '<p class="kucuk">Yapay zekâ kapalı: ' + h((yz.eksik || []).join('; ')) + '. <a href="#/ayarlar">Ayarlar</a></p>'; return; }
      kart.hidden = false; if (nt) nt.hidden = false;
      Api.cagir('yzSonCikti', { is: 'brifing', danisan_id: s.danisan_id, seans_id: id }).then(function (c) { if (c && el('#yz-sonuc') && !el('#yz-sonuc').innerHTML) el('#yz-sonuc').innerHTML = '<h3>Brifing</h3>' + yzMetin(c.metin) + yzAlt(c); }).catch(function () {});
    });
    var yb = el('#yz-brifing'); if (yb) yb.onclick = async function () {
      try { var c = await Api.cagir('yzBrifing', { seans_id: id }); el('#yz-sonuc').innerHTML = '<h3>Brifing</h3>' + yzMetin(c.metin) + yzAlt(c) + '<button type="button" class="metin-d" id="yz-yenile">Yeniden üret</button>';
        var yy = el('#yz-yenile'); if (yy) yy.onclick = async function () { try { var c2 = await Api.cagir('yzBrifing', { seans_id: id, yenile: true }); el('#yz-sonuc').innerHTML = '<h3>Brifing</h3>' + yzMetin(c2.metin) + yzAlt(c2); } catch (e) { hata(e); } };
      } catch (e) { hata(e); } };
    var yd = el('#yz-derin'); if (yd) yd.onclick = async function () {
      if (t.kirmizi !== 'YOK') { bildir('Kırmızı bayrak seçiliyken yapay zekâ kullanılmaz; protokolü izleyin.'); return; }
      try { var c = await Api.cagir('yzDerinlestir', { seans_id: id, kirmizi: t.kirmizi, etiketler: { profil: t.profil, evre: t.evre, gundem: t.gundem, sinyaller: t.sinyaller }, not: t.kisa_metin }); el('#yz-sonuc').innerHTML = '<h3>Derinleştir</h3>' + yzMetin(c.metin) + yzAlt(c); } catch (e) { hata(e); } };
    var ysz = el('#yz-ses'); if (ysz) ysz.onclick = async function () {
      try { var r2 = await Api.cagir('yzSesDokum', { seans_id: id }); bildir('Sesli not yazıya çevrildi; dökümü notun altında.'); el('#yz-ozet-sonuc').innerHTML = '<h3>Sesli not dökümü</h3>' + yzMetin(r2.transkript); } catch (e) { hata(e); } };
    var yo = el('#yz-ozet'); if (yo) yo.onclick = async function () {
      if (t.kirmizi !== 'YOK') { bildir('Kırmızı bayraklı seansın notu yapay zekâya gitmez.'); return; }
      try {
        await notuKaydet();
        var c = await Api.cagir('yzOzet', { seans_id: id }), v = c.veri || {};
        var liste = function (a) { return (a || []).length ? '<ul>' + a.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' : '<p class="kucuk">Yok.</p>'; };
        el('#yz-ozet-sonuc').innerHTML = '<div class="yz-ozet"><h3>Özet</h3>' + liste(v.ozet) + '<h3>Farkındalıklar</h3>' + liste(v.farkindaliklar) +
          '<h3>Eylem taslakları</h3>' + ((v.eylem_taslaklari || []).length ? v.eylem_taslaklari.map(function (e, i) {
            return '<div class="satir"><div class="ana"><b>' + h(e.ne) + '</b><span class="kucuk">' + h([e.neden, e.eger_o_zaman, e.bitis_onerisi_gun ? e.bitis_onerisi_gun + ' gün' : ''].filter(Boolean).join(' · ')) + '</span></div><button type="button" class="kucuk-d" data-yze="' + i + '">Ekle</button></div>';
          }).join('') : '<p class="kucuk">Notta eylem yok.</p>') +
          '<h3>Sonraki seans için</h3>' + liste(v.sonraki_seans_icin) +
          '<h3>Danışana mesaj taslağı</h3><textarea id="yz-wa" rows="4">' + h(v.whatsapp || '') + '</textarea><div class="dugmeler"><button type="button" class="wa" id="yz-wa-gonder">WhatsApp\'ta aç</button></div>' + yzAlt(c) + '</div>';
        hepsi('[data-yze]').forEach(function (b) { b.onclick = async function () {
          try { var ey = await Api.cagir('yzEylemOnayla', { seans_id: id, taslak: v.eylem_taslaklari[+b.dataset.yze] }); var el2 = el('#eylem-liste'); if (el2 && ey) { var bos = el2.querySelector('.bos'); if (bos) bos.remove(); el2.insertAdjacentHTML('beforeend', eylemSatiri(ey)); } b.disabled = true; b.textContent = 'Eklendi ✓'; bildir('Eylem eklendi.'); } catch (e) { hata(e); } }; });
        el('#yz-wa-gonder').onclick = function () { var m = el('#yz-wa').value.trim(); if (m) mesaj({ danisan_id: s.danisan_id, metin: m }); };
      } catch (e) { hata(e); }
    };
    // ---- 60 saniyelik kapanış: not → eylemler → sonraki seans → özet ----
    var kp = el('#kapanis'); if (kp) kp.onclick = function () {
      var adim = 1, sonuc = null;
      var $k = function (x) { return document.querySelector(x); }, $$k = function (x) { return Array.prototype.slice.call(document.querySelectorAll(x)); };
      var kap = altSayfa('<div id="kap"></div>'), alan = kap.querySelector('#kap');
      var cizgi = function () { return '<ol class="kap-adim">' + ['Seans', 'Eylemler', 'Sonraki', 'Özet'].map(function (x, i) { return '<li class="' + (i + 1 < adim ? 'gecti' : i + 1 === adim ? 'simdi' : '') + '">' + x + '</li>'; }).join('') + '</ol>'; };
      var ust = function (b) { return '<div class="kap-ust"><h2>' + b + '</h2><button type="button" class="metin-d" id="kap-kapat" aria-label="Kapat">Kapat</button></div>' + cizgi(); };
      var ciz = function () {
        if (adim === 1) {
          var puan = ''; for (var i = 1; i <= 10; i++) puan += '<button type="button" class="cip' + (String(t.puan) === String(i) ? ' secili' : '') + '" data-kpuan="' + i + '">' + i + '</button>';
          alan.innerHTML = ust('Seans nasıl geçti?') + '<label>Seans puanı</label><div class="cipler puan-sec">' + puan + '</div>' +
            '<label for="kap-kisa">Kısa not</label><textarea id="kap-kisa" rows="3">' + h(t.kisa_metin || '') + '</textarea><label for="kap-fark">Danışanın farkındalıkları</label><textarea id="kap-fark" rows="2">' + h(t.farkindaliklar || '') + '</textarea>' +
            '<div class="dugmeler"><button type="button" id="kap-ileri">Devam</button></div>';
          $$k('[data-kpuan]').forEach(function (b) { b.onclick = function () { t.puan = b.dataset.kpuan; kaydetYerel(); $$k('[data-kpuan]').forEach(function (x) { x.classList.toggle('secili', x === b); }); }; });
          $k('#kap-ileri').onclick = async function () { t.kisa_metin = $k('#kap-kisa').value; t.farkindaliklar = $k('#kap-fark').value; kaydetYerel(); if (el('#kisa')) el('#kisa').value = t.kisa_metin; if (el('#fark')) el('#fark').value = t.farkindaliklar;
            try { await notuKaydet(); adim = 2; ciz(); } catch (e) { hata(e); } };
        } else if (adim === 2) {
          var bu = eylemler.filter(function (e) { return e.seans_id === id; });
          alan.innerHTML = ust('Eylemler') + (bu.length ? bu.map(function (e) { return '<div class="satir"><div class="ana"><b>' + h(e.ne) + '</b><span class="kucuk">' + (e.bitis_tarihi ? h(tarih(e.bitis_tarihi)) : 'tarih yok') + (e.eger_o_zaman ? ' · ' + h(e.eger_o_zaman) : '') + '</span></div></div>'; }).join('') : '<p class="bos">Bu seansta eylem yok.</p>') +
            '<form id="kap-ey"><label for="kap-ne">Yeni eylem</label><input id="kap-ne" name="ne" placeholder="Ne yapacak?"><div class="iki"><div><label for="kap-bit">Bitiş</label><input id="kap-bit" name="bitis_tarihi" type="date"></div><div><label for="kap-eoz">Eğer … o zaman …</label><input id="kap-eoz" name="eger_o_zaman"></div></div><div class="dugmeler"><button type="submit" class="ikincil kucuk-d">Eylemi ekle</button></div></form>' +
            '<div class="dugmeler"><button type="button" class="ikincil" id="kap-geri">Geri</button><button type="button" id="kap-ileri">Devam</button></div>';
          $k('#kap-ey').onsubmit = async function (ev) { ev.preventDefault(); var f = formVeri(ev.target); if (!f.ne) { bildir('Eylemi yaz.'); return; } f.seans_id = id; f.danisan_id = s.danisan_id; f.program_id = s.program_id;
            try { var e = await Api.cagir('eylemKaydet', { eylem: f }); eylemler.push(e); if (el('#eylem-liste')) { el('#eylem-liste').innerHTML = eylemler.map(eylemSatiri).join(''); eylemDugmeleri(); } ciz(); } catch (er) { hata(er); } };
          $k('#kap-geri').onclick = function () { adim = 1; ciz(); }; $k('#kap-ileri').onclick = function () { adim = 3; ciz(); };
        } else if (adim === 3) {
          var vars = new Date(Date.now() + 14 * 86400000 + 3 * 3600000).toISOString().slice(0, 10) + 'T' + String(s.tarih_saat).slice(11, 16);
          alan.innerHTML = ust('Sonraki seans') + '<p class="kucuk">Boş bırakırsan seans planlanmaz; özet mesajında "birlikte planlayalım" yazar.</p>' +
            '<div class="iki"><div><label for="kap-tar">Tarih ve saat</label><input id="kap-tar" type="datetime-local" value="' + h(vars) + '"></div><div><label for="kap-tur">Tür</label>' + sec('kap_tur', 'Dönüşüm', ['Dönüşüm', 'Ara değerlendirme', 'Tamamlama', 'Veli görüşmesi', 'Üçlü görüşme', 'Takip']) + '</div></div>' +
            '<label class="satir-onay"><input type="checkbox" id="kap-plansiz"> Şimdi planlama</label><div class="dugmeler"><button type="button" class="ikincil" id="kap-geri">Geri</button><button type="button" id="kap-ileri">Seansı kapat</button></div>';
          $k('#kap-geri').onclick = function () { adim = 2; ciz(); };
          $k('#kap-ileri').onclick = async function () {
            var v = { seans_id: id, durum: 'Yapıldı' };
            if (!$k('#kap-plansiz').checked && $k('#kap-tar').value) v.sonraki = { tarih_saat: $k('#kap-tar').value, tur: alan.querySelector('[name=kap_tur]').value };
            try { sonuc = await Api.cagir('seansKapat', v); s.durum = 'Yapıldı'; hepsi('[data-sd]').forEach(function (x) { x.classList.toggle('secili', x.dataset.sd === 'Yapıldı'); x.classList.toggle('ikincil', x.dataset.sd !== 'Yapıldı'); }); adim = 4; ciz(); } catch (e) { hata(e); }
          };
        } else {
          alan.innerHTML = ust('Danışana özet') + '<textarea id="kap-metin" rows="8">' + h(sonuc.metin || '') + '</textarea>' +
            '<ul class="kap-ozet kucuk"><li>Seans Yapıldı' + (sonuc.program ? ' · ' + h(sonuc.program.kullanilan) + '/' + h(sonuc.program.seans_hakki) : '') + '</li>' + (sonuc.sonraki ? '<li>Sonraki seans: ' + h(tarih(sonuc.sonraki.tarih_saat, true)) + '</li>' : '') +
            (sonuc.otopilot && sonuc.otopilot.length ? '<li>Otomatik pilot ' + sonuc.otopilot.length + ' form gönderdi</li>' : '') + '</ul>' +
            '<div class="dugmeler"><button type="button" class="wa" id="kap-wa">' + (sonuc.telefon_var ? 'WhatsApp\'ta gönder' : 'Metni kopyala') + '</button><button type="button" class="ikincil" id="kap-bitir">Göndermeden bitir</button></div>';
          $k('#kap-wa').onclick = function () { mesaj({ danisan_id: s.danisan_id, sablon: 'SEANS_OZETI', seans_id: id, metin: $k('#kap-metin').value }); altSayfaKapat(); bildir('Seans kapatıldı.'); };
          $k('#kap-bitir').onclick = function () { altSayfaKapat(); bildir('Seans kapatıldı.'); };
        }
        var kk = $k('#kap-kapat'); if (kk) kk.onclick = altSayfaKapat;
      };
      ciz();
    };
    var oq = el('#oturum-qr'); if (oq) oq.onclick = async function () {
      try { var r = await Api.cagir('oturumBaglantisi', { seans_id: id });
        var k2 = altSayfa('<div class="kap-ust"><h2>Oturum QR\'ı</h2><button type="button" class="metin-d" id="qr-kapat">Kapat</button></div><p class="kucuk">Katılımcılar telefon kamerasıyla okutur: katılımını e-posta ya da telefonuyla işler, ardından oturumu anonim değerlendirir. Bağlantı oturum günü ve ertesi gün geçerli.</p>' +
          '<div class="qr-kutu">' + qrSvg(r.url) + '</div><div class="dugmeler"><button type="button" class="ikincil kucuk-d" id="qr-kopya">Bağlantıyı kopyala</button></div>');
        k2.querySelector('#qr-kapat').onclick = altSayfaKapat; k2.querySelector('#qr-kopya').onclick = function () { kopyala(r.url); };
      } catch (e) { hata(e); } };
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
              t.sesli = r2.dosya_id; kaydetYerel(); var yzs = el('#yz-ses'); if (yzs) yzs.hidden = false; el('#ses-durum').textContent = 'Sesli not Drive\'a kaydedildi. Notu kaydetmeyi unutmayın.';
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
      if (o.durum === 'Bekliyor' || o.durum === 'Bildirildi') bekleyen += sayi(o.tahsil_edilecek);
      if (o.durum === 'Gecikti') geciken += sayi(o.tahsil_edilecek);
    });
    var liste = r.Odemeler.filter(function (o) { return filtre === 'Tümü' || (filtre === 'Açık' ? (o.durum !== 'Ödendi' && o.durum !== 'İptal') : o.durum === filtre); })
      .sort(function (a, b) { return (a.durum === 'Bildirildi' ? 0 : 1) - (b.durum === 'Bildirildi' ? 0 : 1) || (a.vade < b.vade ? -1 : 1); });
    E.innerHTML = '<h1>Ödemeler</h1><div class="ozet"><div class="kart"><div class="sayi para" style="font-size:1.1rem">' + para(tahsil) + '</div><div class="kucuk">bu ay tahsil</div></div>' +
      '<div class="kart"><div class="sayi para" style="font-size:1.1rem">' + para(bekleyen) + '</div><div class="kucuk">bekleyen</div></div>' +
      '<div class="kart"><div class="sayi para" style="font-size:1.1rem;color:var(--kirmizi)">' + para(geciken) + '</div><div class="kucuk">geciken</div></div></div>' +
      '<div class="kart"><div class="cipler">' + ['Açık', 'Bildirildi', 'Gecikti', 'Ödendi', 'Tümü'].map(function (d) { return '<a class="cip' + (d === filtre ? ' secili' : '') + '" style="text-decoration:none" href="#/odemeler?durum=' + d + '">' + d + '</a>'; }).join('') + '</div>' +
      (liste.length ? liste.map(function (o) {
        var p = prog[o.program_id] || {};
        var f = gunFark(bugun(), o.vade), ne = o.durum === 'Ödendi' ? 'ödendi ' + tarih(o.tahsil_tarihi || o.vade) : (f < 0 ? (-f) + ' gün gecikti' : f === 0 ? 'vade bugün' : 'vade ' + tarih(o.vade));
        return '<div class="odeme-satir"><div class="od-ust"><b>' + h(ad[p.danisan_id] || ad[p.kurum_id] || '') + '</b><span class="para">' + para(o.tahsil_edilecek) + '</span></div>' +
          '<div class="od-alt"><span class="kucuk">' + h(p.urun_kodu) + ', ' + h(o.taksit_no) + '. taksit, ' + h(ne) + (o.esmm_no ? ', e-SMM ' + h(o.esmm_no) : '') + (o.durum === 'Bildirildi' ? '; ' + h(bildirimAlt(o)) : '') + '</span>' + durumEtiketi(o.durum) + '</div>' +
          (o.durum === 'Bildirildi' ? '<div class="od-dugme">' + bildirimDugmeleri(o) + '</div>' : o.durum !== 'Ödendi' ? '<div class="od-dugme">' + (p.danisan_id ? '<button class="kucuk-d wa" data-owa="' + h(o.odeme_id) + '" data-d="' + h(p.danisan_id) + '">Hatırlat</button>' : '') + '<button class="kucuk-d" data-od="' + h(o.odeme_id) + '">Ödendi olarak işaretle</button></div>' : (faturaDugmesi(o) ? '<div class="od-dugme">' + faturaDugmesi(o) + '</div>' : '')) + '</div>';
      }).join('') : '<div class="bos">Kayıt yok.</div>') + '</div><p class="kucuk">e-SMM GİB portalında kesilir; numarası "Ödendi" işaretlenirken girilir; PDF dosyası "Fatura yükle" ile danışan ya da kurum alanına konur.</p>';
    odemeDugmeleri(); faturaBagla();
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
      el('#tl').innerHTML = l.map(function (t) { return teknikKarti(t, { not: t.adim, ayrinti: true }); }).join('') || '<div class="bos">Sonuç yok.</div>';
    }
    el('#ta').oninput = ciz;
    hepsi('[data-g]').forEach(function (b) { b.onclick = function () { secGundem = b.dataset.g; hepsi('[data-g]').forEach(function (x) { x.classList.toggle('secili', x === b); }); ciz(); }; });
    ciz();
  };

  // ---------------- Raporlar (gelir panosu) ----------------
  EKRANLAR.raporlar = async function () {
    yukleniyor();
    var r = await Api.hizli('gelirPanosu', {}, tazele());
    var z = r.ozet, AYK = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    var ayAd = function (a) { return AYK[Number(a.slice(5, 7)) - 1]; };
    var degisim = z.gecen_ay ? Math.round((z.bu_ay - z.gecen_ay) / Math.abs(z.gecen_ay) * 100) : null;
    var kutu = function (et, deger, alt) { return '<div class="kpi"><span>' + h(et) + '</span><b>' + deger + '</b>' + (alt ? '<em>' + alt + '</em>' : '') + '</div>'; };
    E.innerHTML = '<h1>Raporlar</h1>' +
      '<div class="kpi-izgara">' + kutu('Bu ay tahsilat', para(z.bu_ay), degisim === null ? '' : (degisim >= 0 ? '+' : '') + degisim + '% geçen aya göre') +
      kutu('Bekleyen', para(z.bekleyen), z.geciken ? para(z.geciken) + ' gecikti' : 'gecikme yok') + kutu('Aktif danışan', z.aktif_danisan, z.aktif_program + ' aktif program') +
      kutu('Bu ay doluluk', '%' + z.doluluk, z.bu_ay_seans_saat + ' / ' + Math.round(z.kapasite_saat * 4.3) + ' saat') + '</div>' +
      '<div class="kart"><h2>Aylık tahsilat</h2><p class="kucuk">Son 12 ay · toplam ' + para(z.son12) + ' · iadeler düşülmüş</p>' +
      sutunGrafik(r.aylar.map(function (a) { return { etiket: ayAd(a.ay), deger: a.tahsil, ipucu: ayAd(a.ay) + ' ' + a.ay.slice(0, 4) + ': ' + para(a.tahsil) }; }), { para: true, etiketAralik: 2, baslik: 'Aylık tahsilat' }) + '</div>' +
      '<div class="kart"><h2>Yapılan seans</h2><p class="kucuk">Son 12 ay · bildirimsiz iptal dahil</p>' +
      sutunGrafik(r.aylar.map(function (a) { return { etiket: ayAd(a.ay), deger: a.seans, ipucu: ayAd(a.ay) + ': ' + a.seans + ' seans, ' + a.yeni_danisan + ' yeni danışan' }; }), { etiketAralik: 2, yukseklik: 140, baslik: 'Aylık seans' }) + '</div>' +
      '<div class="kart"><h2>Ürüne göre tahsilat</h2><p class="kucuk">Son 12 ay</p>' + (r.urunler.length ? yatayGrafik(r.urunler.map(function (u) { return { etiket: u.urun, deger: u.tahsil, ipucu: u.ad + ': ' + para(u.tahsil) }; }), { para: true }) : '<p class="bos">Henüz tahsilat yok.</p>') + '</div>' +
      '<div class="kart"><h2>Beklenen tahsilat</h2>' + yatayGrafik(r.gelecek.map(function (g, i) { return { etiket: i === 0 ? 'Bu ay' : ayAd(g.ay), deger: g.beklenen, ipucu: g.ay + ': ' + para(g.beklenen) + (i === 0 ? ' (gecikenler dahil)' : '') }; }), { para: true }) + '</div>' +
      '<div class="kart"><details><summary>Tablo görünümü</summary><table class="liste"><tr><th>Ay</th><th>Tahsilat</th><th>Seans</th><th>Yeni danışan</th></tr>' +
      r.aylar.slice().reverse().map(function (a) { return '<tr><td>' + h(ayAd(a.ay) + ' ' + a.ay.slice(0, 4)) + '</td><td>' + para(a.tahsil) + '</td><td>' + a.seans + '</td><td>' + a.yeni_danisan + '</td></tr>'; }).join('') + '</table></details></div>';
    grafikIpucuBagla();
  };

  // ---------------- Danışan haritası ----------------
  EKRANLAR.harita = async function () {
    yukleniyor();
    var r = await Api.hizli('haritaVerisi', {}, tazele());
    var bugunS = bugun();
    var kolon = r.asamalar.map(function (as) {
      var l = r.kartlar.filter(function (x) { return x.asama === as; });
      return '<section class="harita-kolon' + (l.length ? '' : ' bos-kolon') + '"><div class="harita-bas"><b>' + h(as) + '</b><span class="etiket">' + l.length + '</span></div>' + (l.length ? l.map(function (x) {
        var kg = x.gecerlilik_bitis ? gunFark(bugunS, x.gecerlilik_bitis) : null;
        return '<a class="harita-kart' + (x.ilgi.length ? ' ilgi' : '') + '" href="#/danisan/' + h(x.danisan_id) + '"><b>' + h(x.ad) + '</b><span class="kucuk">' + h(x.sira || 'Yolculuk tamam') + '</span>' +
          '<span class="harita-alt">' + (x.urun ? '<span class="etiket">' + h(x.urun) + '</span>' : '') + (x.kalan !== null ? '<span>' + x.kalan + '/' + h(x.seans_hakki) + ' kaldı</span>' : '') + (kg !== null && kg <= 21 ? '<span class="' + (kg <= 7 ? 'dikkat' : '') + '">' + (kg >= 0 ? kg + ' gün' : 'süre geçti') + '</span>' : '') +
          (x.otopilot ? '<span title="Otomatik pilot açık">oto</span>' : '') + (x.eksik ? '<span class="dikkat">' + x.eksik + ' eksik</span>' : '') + '</span>' +
          (x.ilgi.length ? '<span class="kucuk ilgi-neden">' + h(x.ilgi.join(' · ')) + '</span>' : '') + '</a>';
      }).join('') : '<p class="bos kucuk">Kimse yok.</p>') + '</section>';
    }).join('');
    E.innerHTML = '<div class="sayfa-bas"><h1>Danışan haritası</h1><a class="dugme ikincil kucuk-d" href="#/saatler">Saat defteri</a></div><p class="form-aciklama">Aktif ve aday danışanlar yolculuktaki aşamalarına göre. Altın kenarlı kartlar ilgi bekliyor.</p>' +
      '<div class="cipler harita-ozet">' + r.asamalar.map(function (as, i) { var n2 = r.kartlar.filter(function (x) { return x.asama === as; }).length; return '<button type="button" class="cip" data-hk="' + i + '">' + h(as) + ' · ' + n2 + '</button>'; }).join('') + '</div><div class="harita">' + kolon + '</div>';
    hepsi('[data-hk]').forEach(function (b) { b.onclick = function () { var k2 = hepsi('.harita-kolon')[+b.dataset.hk]; if (k2) k2.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); }; });
  };
  // ---------------- Koçluk saati defteri ----------------
  EKRANLAR.saatler = async function () {
    yukleniyor();
    var r = await Api.hizli('saatDefteri', {}, tazele());
    var virgul = function (x) { return String(x).replace('.', ','); };
    E.innerHTML = '<h1>Koçluk saati defteri</h1><p class="form-aciklama">"Yapıldı" işaretlenen seanslar kendiliğinden kaydolur (kimya görüşmeleri hariç). Yetkinlik belgesi başvurularında istenen koçluk deneyimi kaydı için dışa aktarılabilir.</p>' +
      '<div class="kpi-izgara"><div class="kpi"><span>Toplam</span><b>' + virgul(Math.round((r.toplam + r.onceki) * 10) / 10) + ' sa</b><em>' + (r.onceki ? virgul(r.onceki) + ' sa önceki kayıt dahil' : 'uygulamadaki seanslar') + '</em></div>' +
      '<div class="kpi"><span>Ücretli</span><b>' + virgul(r.ucretli) + ' sa</b></div><div class="kpi"><span>Grup</span><b>' + virgul(r.grup) + ' sa</b></div><div class="kpi"><span>Danışan / kurum</span><b>' + r.danisan_sayisi + '</b></div></div>' +
      '<div class="kart"><div class="kart-bas"><h2>Seanslar</h2><button type="button" class="ikincil kucuk-d" id="saat-csv">CSV indir</button></div>' + (r.satirlar.length ? '<table class="liste"><tr><th>Tarih</th><th>Danışan</th><th>Tür</th><th>Saat</th><th>Ücret</th></tr>' +
        r.satirlar.map(function (x) { return '<tr><td>' + h(tarih(x.tarih)) + '</td><td>' + h(x.danisan) + '</td><td>' + h(x.tur + (x.tur === 'Grup' ? ' (' + x.kisi + ')' : '')) + '</td><td>' + virgul(x.saat) + '</td><td>' + h(x.ucret) + '</td></tr>'; }).join('') + '</table>' : '<p class="bos">Henüz yapılmış seans yok.</p>') + '</div>' +
      '<p class="kucuk">Uygulamadan önceki saatlerini Ayarlar sayfasında (veri tablosu) KOCLUK_SAAT_ONCEKI satırına yazabilirsin.</p>';
    el('#saat-csv').onclick = function () {
      var satir = [['Tarih', 'Danışan', 'Ürün', 'Tür', 'Katılımcı', 'Saat', 'Ücret']].concat(r.satirlar.map(function (x) { return [x.tarih, x.danisan, x.urun, x.tur, x.kisi, String(x.saat).replace('.', ','), x.ucret]; }));
      var csv = '﻿' + satir.map(function (l) { return l.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
      var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = url; a.download = 'kocluk_saatleri.csv'; document.body.appendChild(a); a.click(); a.remove();
    };
  };

  // ---------------- Kaynak kütüphanesi ----------------
  function dosyaOku(file, maksMb) {
    return new Promise(function (coz, red) {
      if (file.size > maksMb * 1024 * 1024) { red(new Error('Dosya en fazla ' + maksMb + ' MB olabilir.')); return; }
      var r = new FileReader(); r.onload = function () { coz({ ad: file.name, mime: file.type || 'application/pdf', base64: String(r.result).split(',')[1] }); };
      r.onerror = function () { red(new Error('Dosya okunamadı.')); }; r.readAsDataURL(file);
    });
  }
  function kaynakFormu(x) {
    x = x || { kitle: 'Hepsi', hedef_rol: 'Danışan', tetik: 'Elle' };
    return '<form class="kart kaynak-form"' + (x.kaynak_id ? ' data-kid="' + h(x.kaynak_id) + '"' : '') + '><h2>' + (x.kaynak_id ? 'Kaynağı düzenle' : 'Yeni kaynak') + '</h2>' +
      '<label>Ad <span class="zorunlu">*</span></label><input name="ad" required value="' + h(x.ad || '') + '" placeholder="Örn. Değerler Kitapçığı">' +
      '<label>Kısa açıklama</label><input name="aciklama" value="' + h(x.aciklama || '') + '" placeholder="Danışan ne zaman, neden okusun?">' +
      '<div class="iki"><div><label>Kimin için</label>' + sec('hedef_rol', x.hedef_rol, [['Danışan', 'Danışan'], ['Veli', 'Veli']]) + '</div><div><label>Kitle</label>' + sec('kitle', x.kitle, [['Hepsi', 'Herkes'], ['Bireysel', 'Bireysel danışan'], ['Sporcu', 'Sporcu']]) + '</div></div>' +
      '<div class="iki"><div><label>Ne zaman paylaşılsın</label>' + sec('tetik', x.tetik, [['Elle', 'Ben paylaşırım'], ['Program başlangıcı', 'Program başlayınca'], ['Seans', 'N. seanstan sonra'], ['Mezuniyet', 'Program tamamlanınca']]) + '</div>' +
      '<div class="tetik-no"' + (x.tetik === 'Seans' ? '' : ' hidden') + '><label>Seans numarası</label><input name="tetik_deger" type="number" min="1" value="' + h(x.tetik_deger || 1) + '"></div></div>' +
      (x.kaynak_id ? '<label class="satir-onay"><input type="checkbox" name="aktif"' + (x.aktif !== 'H' ? ' checked' : '') + '> Yayında (kapatınca danışan alanında görünmez, yeni paylaşım yapılmaz)</label>' : '') +
      '<label>' + (x.kaynak_id ? 'Dosyayı değiştir (isteğe bağlı)' : 'Dosya (PDF, en çok 15 MB)') + '</label><input type="file" name="dosya" accept="application/pdf,image/*,.docx,.pptx">' +
      '<label>ya da bağlantı</label><input name="url" value="' + h(x.url || '') + '" placeholder="https://…">' +
      '<p class="kucuk">Otomatik paylaşım, danışanda otomatik pilot açıksa ve kişi danışan alanına davet edildiyse çalışır. Kişiye e-postayla haber verilir; açıp açmadığı danışan kartında görünür.</p>' +
      '<div class="dugmeler"><button type="submit">' + (x.kaynak_id ? 'Kaydet' : 'Kaynağı ekle') + '</button>' + (x.kaynak_id ? '<button type="button" class="ikincil" data-kvaz="1">Vazgeç</button>' : '') + '</div></form>';
  }
  function kaynakFormBagla(f) {
    f.tetik.onchange = function () { f.querySelector('.tetik-no').hidden = f.tetik.value !== 'Seans'; };
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      var v = { ad: f.ad.value, aciklama: f.aciklama.value, hedef_rol: f.hedef_rol.value, kitle: f.kitle.value, tetik: f.tetik.value, tetik_deger: f.tetik_deger.value, url: f.url.value.trim() };
      if (f.dataset.kid) { v.kaynak_id = f.dataset.kid; v.aktif = f.aktif.checked ? 'E' : 'H'; }
      try {
        var dosya = f.dosya.files[0] ? await dosyaOku(f.dosya.files[0], 15) : null;
        if (dosya) delete v.url;
        await Api.cagir('kaynakKaydet', { kaynak: v, dosya: dosya }); bildir(f.dataset.kid ? 'Kaynak güncellendi.' : 'Kaynak eklendi.'); EKRANLAR.kutuphane();
      } catch (e) { hata(e); }
    };
  }
  EKRANLAR.kutuphane = async function () {
    yukleniyor();
    var l = await Api.hizli('kaynakListe', {}, tazele());
    var TET = { 'Elle': 'elle', 'Program başlangıcı': 'program başlayınca', 'Seans': 'seanstan sonra', 'Mezuniyet': 'program tamamlanınca' };
    E.innerHTML = '<h1>Kaynak kütüphanesi</h1><p class="form-aciklama">Kitapçıklar, rehberler ve bağlantılar. Tetiğe göre doğru zamanda danışan alanına düşer; danışanın açıp açmadığını görürsün.</p>' +
      '<section class="kart"><h2>Kaynaklar</h2>' + (l.length ? l.map(function (x) {
        return '<div class="kaynak-satir" id="ks-' + h(x.kaynak_id) + '"><div class="satir"><div class="ana"><b>' + h(x.ad) + (x.aktif === 'H' ? ' <span class="etiket">yayında değil</span>' : '') + '</b><span class="kucuk">' +
          h([x.tur, x.hedef_rol + (x.kitle !== 'Hepsi' ? ' · ' + x.kitle.toLocaleLowerCase('tr') : ''), x.tetik === 'Seans' ? x.tetik_deger + '. ' + TET.Seans : TET[x.tetik], x.paylasim + ' paylaşım, ' + x.acilan + ' açıldı'].join(' · ')) + '</span></div>' +
          '<button type="button" class="kucuk-d ikincil" data-kac="' + h(x.kaynak_id) + '">Aç</button><button type="button" class="kucuk-d ikincil" data-kduz="' + h(x.kaynak_id) + '">Düzenle</button></div><div class="kaynak-duzen"></div></div>';
      }).join('') : '<p class="bos">Kütüphane boş. Aşağıdan ilk kaynağı ekle.</p>') + '</section>' + kaynakFormu();
    kaynakFormBagla(el('.kaynak-form'));
    hepsi('[data-kac]').forEach(function (b) { b.onclick = function () { var x = l.filter(function (y) { return y.kaynak_id === b.dataset.kac; })[0]; if (x.tur === 'Bağlantı') window.open(x.url, '_blank', 'noopener'); else dosyaIndir('kaynakIndir', { kaynak_id: x.kaynak_id }); }; });
    hepsi('[data-kduz]').forEach(function (b) { b.onclick = function () {
      var x = l.filter(function (y) { return y.kaynak_id === b.dataset.kduz; })[0], kap = el('#ks-' + x.kaynak_id + ' .kaynak-duzen');
      kap.innerHTML = kaynakFormu(x); var f = kap.querySelector('form'); kaynakFormBagla(f); f.querySelector('[data-kvaz]').onclick = function () { kap.innerHTML = ''; }; }; });
  };

  // ---------------- Görünüm (herkes) ----------------
  function gorunumUygula() {
    var g = yerelOku('notiself_gorunum') || {};
    document.documentElement.classList.toggle('buyuk-yazi', !!g.buyuk);
    var koyu = g.tema === 'koyu' || (g.tema === 'sistem' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('koyu-tema', koyu);
  }
  function gorunumKarti() {
    var g = yerelOku('notiself_gorunum') || {};
    return '<div class="kart" id="gorunum"><h2>Görünüm</h2><label class="satir-onay"><input type="checkbox" id="gr-buyuk"' + (g.buyuk ? ' checked' : '') + '> Büyük yazı</label>' +
      '<label>Tema</label><div class="cipler">' + [['acik', 'Açık'], ['koyu', 'Koyu'], ['sistem', 'Telefona göre']].map(function (x) { return '<button type="button" class="cip' + ((g.tema || 'acik') === x[0] ? ' secili' : '') + '" data-tema="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<p class="kucuk">Bu cihazda saklanır.</p></div>';
  }
  function gorunumBagla() {
    var b = el('#gr-buyuk'); if (!b) return;
    var g = yerelOku('notiself_gorunum') || {};
    b.onchange = function () { g.buyuk = b.checked; yerelYaz('notiself_gorunum', g); gorunumUygula(); };
    hepsi('[data-tema]').forEach(function (x) { x.onclick = function () { g.tema = x.dataset.tema; yerelYaz('notiself_gorunum', g); gorunumUygula(); hepsi('[data-tema]').forEach(function (y) { y.classList.toggle('secili', y === x); }); }; });
  }

  // ---------------- Ayarlar ----------------
  function otopilotAyarKarti() {
    var a = S.ayar || {}, acik = String(a.OTOPILOT || '').toLocaleLowerCase('tr') === 'açık';
    return '<form class="kart" id="op-ayar"><h2>Otomatik pilot ve ödeme</h2>' +
      '<label class="satir-onay"><input type="checkbox" name="OTOPILOT"' + (acik ? ' checked' : '') + '> Yeni ve mevcut danışanlarda otomatik pilot varsayılan olarak açık</label>' +
      '<p class="kucuk">Açıkken: seans "Yapıldı" işaretlenince sıradaki formlar danışana gider, 3 günde doldurulmayana bir kez hatırlatılır, çarşamba günleri yetişkin danışanlara "Yaptım / Erteledim" e-postası gider. E-postalar 09.00-21.00 arasında çıkar. Danışan kartından kişi bazında açıp kapatabilirsin.</p>' +
      '<label class="satir-onay"><input type="checkbox" name="PAZARTESI_BRIFING"' + (String(a.PAZARTESI_BRIFING || 'Açık').toLocaleLowerCase('tr') === 'açık' ? ' checked' : '') + '> Pazartesi sabahı bana haftanın brifingi gelsin</label>' +
      '<label>IBAN</label><input name="IBAN" value="' + h(String(a.IBAN || '').replace(/(.{4})/g, '$1 ').trim()) + '" placeholder="TR00 0000 0000 0000 0000 0000 00" autocomplete="off">' +
      '<label>Hesap sahibi</label><input name="HESAP_SAHIBI" value="' + h(a.HESAP_SAHIBI || '') + '">' +
      '<label>Ödeme notu</label><input name="ODEME_NOTU" value="' + h(a.ODEME_NOTU || '') + '">' +
      '<label>Seans randevu sayfası</label><input name="RANDEVU_URL" value="' + h(a.RANDEVU_URL || '') + '" placeholder="https://calendar.app.google/…">' +
      '<p class="kucuk">IBAN boşsa danışan alanında ödeme bilgisi görünmez; danışan yine "Ödedim" diyebilir. Randevu sayfası, başlangıç akışının "İlk seans" adımında gösterilir.</p>' +
      '<div class="dugmeler"><button type="submit">Kaydet</button><a class="dugme ikincil" href="#/kutuphane">Kaynak kütüphanesi</a></div></form>';
  }
  function otopilotAyarBagla() {
    var f = el('#op-ayar'); if (!f) return;
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      var iban = f.IBAN.value.replace(/\s+/g, '').toUpperCase();
      if (iban && !/^TR\d{24}$/.test(iban)) { bildir('IBAN TR ile başlayan 26 karakter olmalı.'); f.IBAN.focus(); return; }
      var degerler = { OTOPILOT: f.OTOPILOT.checked ? 'Açık' : 'Kapalı', PAZARTESI_BRIFING: f.PAZARTESI_BRIFING.checked ? 'Açık' : 'Kapalı', IBAN: iban, HESAP_SAHIBI: f.HESAP_SAHIBI.value.trim(), ODEME_NOTU: f.ODEME_NOTU.value.trim(), RANDEVU_URL: f.RANDEVU_URL.value.trim() };
      try {
        for (var k in degerler) if (String((S.ayar || {})[k] || '') !== degerler[k]) await Api.cagir('kaydet', { sayfa: 'Ayarlar', kayit: { anahtar: k, deger: degerler[k] } });
        await baslangicYukle(true); bildir('Kaydedildi.'); EKRANLAR.ayarlar();
      } catch (e) { hata(e); }
    };
  }
  EKRANLAR.ayarlar = async function () {
    if (!Object.keys(S.ayar || {}).length) { yukleniyor(); await baslangicYukle(false); }
    var t = S.teknik || yerelOku('notiself_teknik');
    E.innerHTML = '<h1>Ayarlar</h1>' +
      '<div class="kart"><h2>Teknik kütüphanesi</h2><p class="kucuk">' + (t ? t.teknikler.length + ' teknik · son okuma ' + h(t.okunma) : 'Yüklenmedi') + '</p>' +
      '<div class="dugmeler"><button class="ikincil" id="yenile">Teknikleri ve ayarları yenile</button></div></div>' +
      otopilotAyarKarti() + gorunumKarti() +
      '<div class="kart"><h2>Araçlar</h2><div class="dugmeler"><a class="dugme ikincil" href="#/harita">Danışan haritası</a><a class="dugme ikincil" href="#/saatler">Koçluk saati defteri</a><a class="dugme ikincil" href="#/kutuphane">Kaynak kütüphanesi</a></div></div>' +
      '<div class="kart" id="yz-ayar"><h2>Yapay zekâ</h2><p class="kucuk">Durum yükleniyor…</p></div>' +
      '<div class="kart"><h2>Oturum</h2><p class="kucuk">' + h(localStorage.getItem('notiself_eposta') || '') + '</p><div class="dugmeler"><button class="ikincil" id="cikis">Çıkış yap</button></div></div>' +
      '<div class="kart"><details><summary>Gelişmiş: uygulama adresi</summary><label>Apps Script /exec adresi</label><input id="url" value="' + h(Api.apiUrl()) + '">' +
      '<div class="dugmeler"><button id="url-k">Adresi kaydet</button></div></details></div>' +
      '<p class="kucuk">NOTISELF Koç Kokpiti · ön yüz ' + SURUM_ON + ' · Fark Et. Yönet. Dönüştür.</p>';
    S.yz = null;
    yzDurumAl().then(function (y) {
      var k = el('#yz-ayar'); if (!k) return;
      k.innerHTML = '<h2>Yapay zekâ</h2><p>' + (y.hazir ? '<span class="etiket yesil">Açık</span>' : '<span class="etiket">Kapalı</span>') + '</p>' +
        (y.eksik && y.eksik.length ? '<ul class="kucuk">' + y.eksik.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' : '') +
        (y.limit_usd !== undefined ? '<p class="kucuk">Bu ay tahmini harcama: ' + Number(y.harcama_usd || 0).toFixed(2) + ' / ' + h(y.limit_usd) + ' USD<br>Model: ' + h(y.model) + ' · ses: ' + h(y.model_ses) + '</p>' : '') +
        '<p class="kucuk">Yalnızca yurt dışı aktarım ve özel nitelikli veri onayı veren danışanlarda çalışır. Ad, iletişim, sağlık yanıtları ve kırmızı bayraklı notlar gönderilmez.</p>';
    });
    otopilotAyarBagla(); gorunumBagla();
    el('#url-k').onclick = function () { localStorage.setItem('notiself_api', Api.temizUrl(el('#url').value)); bildir('Adres kaydedildi.'); };
    el('#yenile').onclick = async function () { try { await baslangicYukle(true); bildir('Güncellendi.'); EKRANLAR.ayarlar(); } catch (e) { hata(e); } };
    el('#cikis').onclick = async function () { try { await Api.cagir('cikis'); } catch (e) { /* yine de çık */ } Api.cikis(); localStorage.removeItem('notiself_rol'); location.hash = '#/giris'; };
  };

  // ---------------- portal.js ile paylaşılanlar ----------------
  window.NS = { E: E, EKRANLAR: EKRANLAR, h: h, el: el, hepsi: hepsi, bildir: bildir, hata: hata, yukleniyor: yukleniyor, tarih: tarih, para: para, sayi: sayi,
    durumEtiketi: durumEtiketi, formVeri: formVeri, tazele: tazele, patika: patika, GUN_TAM: GUN_TAM, AY_TAM: AY_TAM, tarihNesne: tarihNesne, saat: saat, gunFark: gunFark,
    bugun: bugun, yanitGorunum: yanitGorunum, rol: rol, dosyaIndir: dosyaIndir, grupluGrafik: grupluGrafik, grafikIpucuBagla: grafikIpucuBagla, belgeAc: belgeAc,
    halka: halka, IK: IK, basHarf: basHarf, selam: selam, OLCEK_MAX: OLCEK_MAX,
    icsIndir: icsIndir, qrSvg: qrSvg, altSayfa: altSayfa, altSayfaKapat: altSayfaKapat, kopyala: kopyala, dosyaOku: dosyaOku, gorunumKarti: gorunumKarti, gorunumBagla: gorunumBagla, sec: sec };

  // ---------------- başlat ----------------
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  baglanti();
  gorunumUygula();
  Api.uyandir();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) Api.uyandir(); });
  setTimeout(yonlendir, 0); // portal.js ekranlarını kaydetsin diye bir tur beklenir
})();
