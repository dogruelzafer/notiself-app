/* NOTISELF danışan alanı — Aşama 7.2 (danışan ve veli) */
(function () {
  'use strict';
  var N = window.NS, E = N.E, h = N.h, el = N.el, hepsi = N.hepsi, bildir = N.bildir, hata = N.hata;

  var IK = {
    p: '<svg viewBox="0 0 24 24"><path d="M4 19c3-7 6-11 8-11s5 4 8 11"/><circle cx="12" cy="5" r="1.6"/></svg>',
    formlar: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></svg>',
    eylemler: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4 4 10-10"/></svg>',
    odemeler: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14.5h4"/></svg>',
    belgeler: '<svg viewBox="0 0 24 24"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4"/></svg>'
  };
  function menu(rol) {
    if (rol === 'Kurum' || rol === 'Antrenör') return '<a href="#/p" data-r="p"><span class="ik">' + IK.p + '</span>Ana sayfa</a>';
    var l = [['p', 'Ana sayfa', IK.p], ['p-formlar', 'Formlar', IK.formlar]];
    if (rol === 'Danışan') l.push(['p-eylemler', 'Eylemlerim', IK.eylemler]);
    l.push(['p-odemeler', 'Ödemeler', IK.odemeler], ['p-belgeler', 'Belgeler', IK.belgeler]);
    return l.map(function (x) { return '<a href="#/' + x[0] + '" data-r="' + x[0] + '"><span class="ik">' + x[2] + '</span>' + x[1] + '</a>'; }).join('');
  }

  // ---------- veri ----------
  var P = null;
  function secili() { return localStorage.getItem('ns_p_secili') || ''; }
  async function yukle(yenilendi) {
    var r = await Api.hizli('portalBaslangic', { danisan_id: secili() }, yenilendi);
    if (r.secili && r.secili !== secili()) localStorage.setItem('ns_p_secili', r.secili);
    P = r; return r;
  }
  function veliMi() { return P && P.kullanici.rol === 'Veli'; }
  function kisiSecici() {
    if (!P || P.kisiler.length < 2) return '';
    return '<div class="cipler kisi-sec">' + P.kisiler.map(function (k) { return '<button class="cip' + (k.danisan_id === P.secili ? ' secili' : '') + '" data-kisi="' + h(k.danisan_id) + '">' + h(k.hitap || k.ad_soyad.split(' ')[0]) + '</button>'; }).join('') + '</div>';
  }
  function kisiSeciciBagla(ekran) {
    hepsi('[data-kisi]').forEach(function (b) { b.onclick = function () { localStorage.setItem('ns_p_secili', b.dataset.kisi); ekran(); }; });
  }
  function seansSatiri(s) {
    return '<div class="satir"><div class="ana"><b>' + h(N.tarih(s.tarih_saat, true)) + '</b><span class="kucuk">' + h([s.tur, s.yontem, s.sure_dk ? s.sure_dk + ' dk' : ''].filter(Boolean).join(', ')) + '</span></div></div>';
  }
  function bekleyenFormlar() { return P.ozet.gorevler.filter(function (g) { return g.durum === 'Bekliyor'; }); }
  function bekleyenOnaylar() { return P.ozet.onaylar.filter(function (o) { return !o.tamam; }); }

  // ---------- Kurum ve antrenör ----------
  async function kurumEkrani() {
    N.yukleniyor();
    var r;
    try { r = await Api.hizli('kurumBaslangic', { kurum_id: localStorage.getItem('ns_k_secili') || '' }, N.tazele()); }
    catch (e) { E.innerHTML = '<div class="kart"><p>' + h(e.message) + '</p><div class="dugmeler"><button class="ikincil" id="cik">Çıkış yap</button></div></div>'; el('#cik').onclick = cikis; return; }
    var ad = r.kullanici.ad || '';
    var antrenor = N.rol() === 'Antrenör';
    var progs = r.programlar || [], tek = !antrenor && progs.length === 1 ? progs[0] : null;
    var yuzde = function (p) { var hk = N.sayi(p.seans_hakki); return hk ? Math.round(N.sayi(p.kullanilan) / hk * 100) : 0; };
    var virgul = function (x) { return String(Math.round(x * 10) / 10).replace('.', ','); };
    var s = '<section class="kahraman"><span class="goz">' + h(r.kurum.ad) + (antrenor ? ' · antrenör alanı' : ' · kurum alanı') + '</span>' +
      (tek ? '<h1>' + h(tek.ad) + '</h1><p>Programınız yüzde ' + yuzde(tek) + ' tamamlandı' + (tek.gecerlilik_bitis ? '; bitiş ' + h(N.tarih(tek.gecerlilik_bitis)) : '') + '.</p>' +
        '<div class="cizgi-ilerleme" style="max-width:520px;margin-top:1rem"><i style="width:' + yuzde(tek) + '%"></i></div>' +
        '<p class="kucuk" style="color:#D5DAE6;max-width:520px;display:flex;justify-content:space-between">' + (tek.baslangic ? '<span>Başlangıç · ' + h(N.tarih(tek.baslangic)) + '</span>' : '<span></span>') + (tek.gecerlilik_bitis ? '<span>Bitiş · ' + h(N.tarih(tek.gecerlilik_bitis)) + '</span>' : '') + '</p>'
        : '<h1>Merhaba' + (ad ? ' ' + h(ad) : '') + '</h1><p>' + (antrenor ? 'Gözlem kartlarınız burada.' : 'Programlarınız, oturum takvimi, raporlar ve faturalarınız burada.') + '</p>') + '</section>';
    if (r.kurumlar.length > 1) s += '<div class="cipler kisi-sec" style="margin-top:1rem">' + r.kurumlar.map(function (k) { return '<button class="cip' + (k.kurum_id === r.kurum.kurum_id ? ' secili' : '') + '" data-kurum="' + h(k.kurum_id) + '">' + h(k.ad) + '</button>'; }).join('') + '</div>';
    if (antrenor) {
      s += '<section class="kart ust-kart"><h2>Doldurulacak gözlem kartları</h2>' + (r.gorevler.length ? r.gorevler.map(function (g) {
        return '<a class="ik-satir" href="#/p-form/' + h(g.gorev_id) + '"><span class="ik-kutu altin">' + N.IK.dosya + '</span><div class="ana"><b>' + h(g.sporcu) + '</b><span class="kucuk">Antrenör Gözlem Kartı' + (g.son_tarih ? ' · son tarih ' + h(N.tarih(g.son_tarih)) : '') + '</span></div><span class="ok">' + N.IK.ok + '</span></a>';
      }).join('') : '<p class="bos">Şu an bekleyen gözlem kartı yok. Koç yeni bir kart gönderdiğinde e-posta gelir.</p>') +
        (r.gorevler.length > 1 ? '<div class="dugmeler"><a class="dugme altin" href="#/p-hizli">Hızlı mod: hepsini sırayla doldur</a></div>' : '') +
        '<p class="kucuk">Her kart için oyuncu başına yaklaşık 45 saniye yeterli. Gözlemleriniz yalnızca koça ulaşır.</p></section>' +
        (r.ipuclari && r.ipuclari.length ? '<section class="kart"><h2>Bu dönem için destek ipuçları</h2><p class="kucuk">Koçun genel önerileri; seans içerikleri paylaşılmaz.</p>' + r.ipuclari.map(function (x) { return '<div class="satir"><div class="ana"><b>' + h(x.sporcu) + '</b><span class="kucuk">' + h(x.ipucu) + '</span></div></div>'; }).join('') + '</section>' : '') +
        kurumEtkinlik(r.etkinlikler);
    } else {
      var ilk = true;
      progs.forEach(function (p) {
        var gor = [];
        (p.araclar || []).forEach(function (a) { a.alanlar.forEach(function (x) { if (!x.gizli && x.on !== null && x.on !== undefined && x.son !== null && x.son !== undefined && x.son !== '') gor.push((N.sayi(x.son) - N.sayi(x.on)) * (a.arac === 'SAS-2' ? -1 : 1)); }); }); // SAS-2'de düşüş gelişimdir
        var gelisim = gor.length ? gor.reduce(function (t, x) { return t + x; }, 0) / gor.length : null;
        var stat = [[p.katilimci || 0, 'katılımcı'], [N.sayi(p.kullanilan) + ' / ' + N.sayi(p.seans_hakki), 'oturum yapıldı']];
        if (p.katilim_orani !== null && p.katilim_orani !== undefined) stat.push(['%' + p.katilim_orani, 'katılım']);
        if (gelisim !== null) stat.push([(gelisim > 0 ? '+' : '') + virgul(gelisim), 'ortalama gelişim']);
        if (p.degerlendirme && !p.degerlendirme.gizli) stat.push([String(p.degerlendirme.fayda).replace('.', ',') + '/10', 'oturum faydası']);
        var statHtml = '<div class="stat-izgara' + (tek && ilk ? ' ust-izgara' : '') + '">' + stat.map(function (x) { return '<div class="stat"><b>' + h(x[0]) + '</b><span>' + h(x[1]) + '</span></div>'; }).join('') + '</div>';
        var bas = tek ? '' : '<section class="kart' + (ilk ? ' ust-kart' : '') + '"><span class="goz">' + h(p.urun_kodu) + ' · ' + h(p.durum) + '</span><h2 style="margin:.3rem 0 .2rem">' + h(p.ad) + '</h2>' +
          '<p class="kucuk" style="margin:0">' + [p.baslangic ? 'başlangıç ' + h(N.tarih(p.baslangic)) : '', p.gecerlilik_bitis ? 'bitiş ' + h(N.tarih(p.gecerlilik_bitis)) : ''].filter(Boolean).join(' · ') + '</p>' +
          '<div class="cizgi-ilerleme" style="margin-top:.7rem"><i style="width:' + yuzde(p) + '%"></i></div><p class="kucuk" style="margin:0">%' + yuzde(p) + ' tamamlandı</p></section>';
        var olcum = (p.araclar || []).map(function (a) {
          var al = a.alanlar.filter(function (x) { return !x.gizli; });
          if (!al.length) return '';
          var mx = (N.OLCEK_MAX && N.OLCEK_MAX[a.arac]) || 10;
          return '<section class="kart"><div class="kart-bas" style="flex-wrap:wrap"><div><h2 style="margin:0">' + h(a.arac) + '</h2><span class="kucuk">Ön ve son ölçüm ortalaması · ' + mx + ' üzerinden' + (p.katilimci ? ' · ' + p.katilimci + ' kişi' : '') + '</span></div>' +
            '<div class="renk-lejant"><span><i style="background:#A9B4CC"></i>Ön ölçüm</span><span><i style="background:#002461"></i>Son ölçüm</span></div></div>' + al.map(function (x) {
              var on = x.on === null || x.on === undefined || x.on === '' ? null : N.sayi(x.on), son = x.son === null || x.son === undefined || x.son === '' ? null : N.sayi(x.son);
              return '<div class="onson"><div class="onson-bas"><b>' + h(x.alan) + '</b><span>' + (on === null ? '—' : virgul(on)) + ' → <strong>' + (son === null ? '—' : virgul(son)) + '</strong></span></div>' +
                '<div class="cubuk on"><i style="width:' + (on === null ? 0 : Math.min(100, on / mx * 100)) + '%"></i></div><div class="cubuk son"><i style="width:' + (son === null ? 0 : Math.min(100, son / mx * 100)) + '%"></i></div></div>';
            }).join('') + '<p class="kucuk" style="margin:.7rem 0 0">Sonuçlar grup ortalamasıdır; kişi bazlı yanıtlar paylaşılmaz.</p></section>';
        }).join('');
        var hedef = p.hedefler && p.hedefler.length ? '<section class="kart"><h2>Program hedefleri</h2>' + p.hedefler.map(function (x) {
          return '<div class="satir"><div class="ana"><b>' + h(x.ad) + '</b><span class="kucuk">' + (x.paylasildi ? h(x.hedefler || 'Hedef henüz yazılmadı.') : 'Yönetici hedeflerini paylaşmayı seçmedi.') + '</span></div></div>';
        }).join('') + '</section>' : '';
        var oturum = function (x) { var t = N.tarihNesne(x.tarih_saat); return '<div class="ik-satir"><span class="tarih-tas"><b>' + t.getDate() + '</b><span>' + h(N.AY_TAM[t.getMonth()].slice(0, 3)) + '</span></span><div class="ana"><b>' + h(x.tur + (N.saat(x.tarih_saat) ? ' · ' + N.saat(x.tarih_saat) : '')) + '</b><span class="kucuk">' + h([x.yontem, x.sure_dk ? x.sure_dk + ' dk' : ''].filter(Boolean).join(' · ')) + '</span></div>' + N.durumEtiketi(x.durum) + '</div>'; };
        var oturumKart = '<section class="kart"><h2>Sıradaki oturumlar</h2>' + (p.gelecek.length ? p.gelecek.map(oturum).join('') : '<p class="bos">Planlı oturum yok.</p>') +
          (p.gecmis.length ? '<details><summary>Yapılan oturumlar (' + p.gecmis.length + ')</summary>' + p.gecmis.slice().reverse().map(oturum).join('') + '</details>' : '') + '</section>';
        s += bas + statHtml + '<div class="izgara"><div>' + (olcum || '') + hedef + (olcum || hedef ? '' : oturumKart) + '</div><div>' + (olcum || hedef ? oturumKart : '') + '</div></div>';
        ilk = false;
      });
      if (!progs.length) s += '<section class="kart ust-kart"><p class="bos">Aktif program yok.</p></section>';
      (r.teklifler || []).forEach(function (t) {
        s += '<section class="kart teklif-kurum"><span class="goz">Yenileme teklifi</span><h2 style="margin:.3rem 0">' + h(t.ad) + '</h2><p class="kucuk">' + h(t.seans_hakki) + ' oturum · ' + h(t.gecerlilik) + (t.not ? ' · ' + h(t.not) : '') + '</p>' +
          '<dl class="ozet-liste"><div><dt>Bedel (KDV hariç)</dt><dd class="para">' + h(N.para(t.net_kdv_haric)) + '</dd></div><div><dt>KDV</dt><dd class="para">' + h(N.para(t.kdv)) + '</dd></div>' + (N.sayi(t.stopaj) ? '<div><dt>Stopaj</dt><dd class="para">−' + h(N.para(t.stopaj)) + '</dd></div>' : '') + '<div><dt>Ödenecek</dt><dd class="para">' + h(N.para(t.tahsil_edilecek)) + '</dd></div></dl>' +
          (t.taksitler.length > 1 ? '<p class="kucuk">' + t.taksitler.length + ' taksit: ' + t.taksitler.map(function (x) { return N.tarih(x.vade) + ' ' + N.para(x.tahsil_edilecek); }).join(' · ') + '</p>' : '') +
          '<label class="satir-onay"><input type="checkbox" data-tkon="' + h(t.program_id) + '"> Kurum adına teklifi onaylıyorum</label><div class="dugmeler"><button type="button" class="kucuk-d" data-tkonay="' + h(t.program_id) + '">Onayla</button></div></section>';
      });
      s += '<div class="izgara"><div><section class="kart"><h2>Belgeler</h2>' + (r.belgeler.length ? r.belgeler.map(function (b) {
        return '<button type="button" class="ik-satir satir-dugme" data-bi="' + h(b.belge_id) + '"><span class="ik-kutu">' + N.IK.dosya + '</span><div class="ana"><b>' + h(b.ad) + '</b><span class="kucuk">' + h([b.tur, b.tarih ? N.tarih(b.tarih) : ''].filter(Boolean).join(' · ')) + '</span></div><span class="etiket">İndir</span></button>';
      }).join('') : '<p class="bos">Henüz paylaşılan belge yok.</p>') + '</section></div>' +
        '<div><section class="kart"><h2>Ödeme planı</h2>' + (r.odemeler.length ? r.odemeler.map(function (o) {
        return '<div class="satir"><div class="ana"><b>' + (/^\d+$/.test(String(o.taksit_no)) ? h(o.taksit_no) + '. taksit' : h(o.taksit_no)) + ' · ' + h(N.tarih(o.vade)) + '</b><span class="kucuk">' + h(N.para(o.tutar_kdv_haric)) + ' + KDV ' + h(N.para(o.kdv)) + (N.sayi(o.stopaj) ? ' − stopaj ' + h(N.para(o.stopaj)) : '') + (o.esmm_no ? ' · e-SMM ' + h(o.esmm_no) : '') + '</span></div><span class="para">' + h(N.para(o.tahsil_edilecek)) + '</span>' + N.durumEtiketi(o.durum) + (o.fatura ? '<button type="button" class="metin-d" data-fat="' + h(o.odeme_id) + '">Fatura</button>' : '') + '</div>';
      }).join('') : '<p class="bos">Ödeme kaydı yok.</p>') + '</section></div></div>' +
        kurumEtkinlik(r.etkinlikler) +
        '<p class="kucuk gizlilik-not">Bireysel seans içerikleri ICF Etik Kuralları gereği kurumla paylaşılmaz. Ölçüm sonuçları ve oturum değerlendirmeleri yalnızca toplu olarak ve en az 3 kişi yanıtladıysa gösterilir.</p>';
    }
    s += ayarlarim(r.kullanici.bildirim) + '<div class="dugmeler"><button class="ikincil" id="cik">Çıkış yap</button></div>';
    E.innerHTML = s;
    el('#cik').onclick = cikis;
    ayarlarimBagla();
    hepsi('[data-fat]').forEach(function (b) { b.onclick = function () { N.dosyaIndir('faturaIndir', { odeme_id: b.dataset.fat }); }; });
    hepsi('[data-tkonay]').forEach(function (b) { b.onclick = async function () { var c = el('[data-tkon="' + b.dataset.tkonay + '"]');
      if (!c.checked) { bildir('Onay kutusunu işaretleyin.'); return; }
      try { var x = await Api.cagir('kurumTeklifOnayla', { program_id: b.dataset.tkonay, onay: true }); bildir(x.mesaj || 'Onaylandı.'); kurumEkrani(); } catch (e) { hata(e); } }; });
    hepsi('[data-kurum]').forEach(function (b) { b.onclick = function () { localStorage.setItem('ns_k_secili', b.dataset.kurum); kurumEkrani(); }; });
    hepsi('[data-bi]').forEach(function (b) { b.onclick = function () { N.belgeAc(b.dataset.bi); }; });
    if (N.grafikIpucuBagla) N.grafikIpucuBagla();
  }

  function kurumEtkinlik(l) {
    if (!l || !l.length) return '';
    return '<section class="kart"><h2>Kulüp etkinlikleri</h2>' + l.map(function (e) { return '<div class="satir"><div class="ana"><b>' + h(e.tur) + ' · ' + h(N.tarih(e.tarih_saat, true)) + '</b><span class="kucuk">' + h([e.ad, e.yer || e.yontem].filter(Boolean).join(' · ')) + '</span></div></div>'; }).join('') + '</section>';
  }

  // ---------- Antrenör: hızlı mod (gözlem kartları sırayla) ----------
  N.EKRANLAR['p-hizli'] = async function () {
    N.yukleniyor();
    var r = await Api.cagir('kurumBaslangic', { kurum_id: localStorage.getItem('ns_k_secili') || '' });
    var l = r.gorevler || [], i = 0, tamam = 0;
    var sonraki = async function () {
      if (i >= l.length) { E.innerHTML = '<section class="kart ey-kart"><span class="ey-isaret" aria-hidden="true">' + N.IK.onay + '</span><h1>Hepsi tamam</h1><p>' + tamam + ' gözlem kartı gönderildi. Teşekkürler.</p><p class="kucuk ey-alt"><a href="#/p">Ana sayfaya dön</a></p></section>'; return; }
      var g = l[i], f = await Api.cagir('formGetir', { gorev_id: g.gorev_id });
      E.innerHTML = '<div class="hizli-ust"><span class="goz">' + (i + 1) + ' / ' + l.length + '</span><div class="cizgi-ilerleme"><i style="width:' + Math.round(i / l.length * 100) + '%"></i></div></div>' +
        '<h1>' + h(g.sporcu) + '</h1>' + (g.ipucu ? '<p class="not-kutu">' + h(g.ipucu) + '</p>' : '') +
        '<form id="pf" class="kart form-doldur" novalidate>' + f.sorular.map(function (q) { return alan(q, ''); }).join('') + '<div class="dugmeler"><button type="submit">Gönder ve sıradaki</button><button type="button" class="ikincil" id="hz-atla">Atla</button></div></form>';
      var form = el('#pf');
      var oku = function () { var o = {}; Array.prototype.forEach.call(form.elements, function (x) { if (!x.name || x.name.indexOf('q_') !== 0) return; var k = x.name.slice(2); if (x.type === 'checkbox' && x.closest('[data-maks]')) { if (o[k] === undefined) o[k] = ''; if (x.checked) o[k] = o[k] ? o[k] + ' | ' + x.value : x.value; } else if (x.type === 'radio' || x.type === 'checkbox') { if (x.checked) o[k] = x.value; } else o[k] = x.value; }); return o; };
      form.addEventListener('change', function (ev) { var fs = ev.target.closest && ev.target.closest('[data-maks]'); if (fs && fs.dataset.maks && ev.target.checked && fs.querySelectorAll('input:checked').length > Number(fs.dataset.maks)) { ev.target.checked = false; bildir('En fazla ' + fs.dataset.maks + ' seçim.'); } });
      form.onsubmit = async function (ev) { ev.preventDefault();
        var y = oku(), eksik = f.sorular.filter(function (q) { return q.zorunlu === 'E' && q.tip !== 'bolum' && !y[q.soru_kodu]; });
        if (eksik.length) { bildir('İşaretli zorunlu alanları doldurun.'); return; }
        try { await Api.cagir('formGonder', { gorev_id: g.gorev_id, yanitlar: y }); tamam++; i++; window.scrollTo(0, 0); sonraki(); } catch (e) { hata(e); } };
      el('#hz-atla').onclick = function () { i++; window.scrollTo(0, 0); sonraki(); };
    };
    if (!l.length) { location.hash = '#/p'; return; }
    sonraki();
  };

  // ---------- Herkese açık sayfalar: teklif, ön keşif, oturum ----------
  function acikSayfa(ic) { E.innerHTML = '<div class="acik-sayfa">' + ic + '</div>'; }
  N.EKRANLAR.tk = async function (token) {
    N.yukleniyor();
    var r;
    try { r = await Api.cagir('teklifGor', { token: token }); } catch (e) { acikSayfa('<section class="kart ey-kart"><h1>Teklif açılamadı</h1><p>' + h(e.message) + '</p></section>'); return; }
    if (r.kabul) { acikSayfa('<section class="kart ey-kart"><span class="ey-isaret" aria-hidden="true">' + N.IK.onay + '</span><h1>Yolculuk başladı</h1><p>' + h(r.kabul) + ' programın aktif. Danışan alanı daveti e-postana gönderildi; ilk girişte seni kısa bir başlangıç akışı karşılar.</p><p class="kucuk ey-alt"><a href="#/p">Danışan alanına git</a></p></section>'); return; }
    var paket = function (p, i) {
      var ilk = N.sayi(p.ilk_seans_dk), dk = N.sayi(p.seans_dk);
      return '<label class="paket' + (r.paketler.length === 1 ? ' tek' : '') + '"><input type="radio" name="paket" value="' + h(p.program_id) + '"' + (i === 0 ? ' checked' : '') + (r.paketler.length === 1 ? ' hidden' : '') + '>' +
        '<span class="paket-ic"><span class="goz">' + h(p.urun_kodu) + '</span><b class="paket-ad">' + h(p.ad) + '</b>' +
        '<span class="paket-bilgi">' + h(p.seans_hakki) + ' seans · ' + dk + ' dk' + (ilk && ilk !== dk ? ' (ilk seans ' + ilk + ' dk)' : '') + ' · ' + h(p.gecerlilik) + ' içinde</span>' +
        '<span class="paket-fiyat">' + h(N.para(p.tahsil_edilecek)) + '<small>KDV dahil' + (N.sayi(p.taksit_sayisi) > 1 ? ' · ' + h(p.taksit_sayisi) + ' taksit' : '') + '</small></span>' +
        (p.indirim_turu && p.indirim_turu !== 'Yok' && N.sayi(p.indirim_tutari) ? '<span class="kucuk">' + h(p.indirim_turu) + ' indirimi uygulandı (' + h(N.para(p.indirim_tutari)) + ')</span>' : '') +
        (p.taksitler.length > 1 ? '<span class="kucuk paket-taksit">' + p.taksitler.map(function (t) { return t.taksit_no + '. taksit ' + N.tarih(t.vade) + ': ' + N.para(t.tahsil_edilecek); }).join('<br>') + '</span>' : '') + '</span></label>';
    };
    acikSayfa('<section class="teklif-kahraman"><span class="logo"><span class="noti">NOTI</span><span class="self">SELF</span></span><span class="goz">Sana özel program</span><h1>Merhaba ' + h(r.ad) + '</h1>' +
      '<p>' + (r.danisan_ad ? h(r.danisan_ad) + ' için hazırladığım program aşağıda.' : 'Görüşmemizde konuştuklarımıza göre hazırladığım program aşağıda.') + '</p></section>' +
      (r.not ? '<section class="kart"><h2>Konuştuğumuz hedefler</h2><p class="metin-on">' + h(r.not) + '</p></section>' : '') +
      '<form id="tk-form"><section class="kart"><h2>' + (r.paketler.length > 1 ? 'Paketini seç' : 'Program') + '</h2><div class="paketler">' + r.paketler.map(paket).join('') + '</div></section>' +
      '<section class="kart"><h2>Nasıl ilerleyeceğiz?</h2><ol class="tk-adim"><li>Onayladığında programın başlar ve ödeme planın oluşur.</li><li>Danışan alanı davetin e-postana gelir; onaylar, sözleşme ve kısa bilgi formu orada.</li><li>İlk seans tarihini birlikte belirleriz.</li></ol>' +
      '<label class="satir-onay"><input type="checkbox" name="onay"> Seçtiğim programı ve ödeme planını onaylıyorum; hizmet sözleşmesini danışan alanında okuyup onaylayacağım.</label>' +
      '<div class="dugmeler"><button type="submit" class="altin">Programı başlat</button>' + (r.koc_tel ? '<a class="dugme ikincil" target="_blank" rel="noopener" href="https://wa.me/' + h(r.koc_tel) + '?text=' + encodeURIComponent('Merhaba, teklifle ilgili bir sorum var.') + '">Sorum var</a>' : '') + '</div></section></form>' +
      '<p class="kucuk ey-alt">' + h(r.koc) + ' · NOTISELF · Fark Et. Yönet. Dönüştür.</p>');
    el('#tk-form').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, sec = f.querySelector('[name=paket]:checked');
      if (!f.onay.checked) { bildir('Devam etmek için onay kutusunu işaretle.'); return; }
      try { var x = await Api.cagir('teklifKabul', { token: token, program_id: sec.value, onay: true });
        acikSayfa('<section class="kart ey-kart"><span class="ey-isaret" aria-hidden="true">' + N.IK.onay + '</span><h1>Yolculuk başladı</h1><p>' + h(x.program) + ' programın aktif.' + (x.davet_eposta ? ' Danışan alanı daveti ' + h(x.davet_eposta) + ' adresine gönderildi; ilk girişte seni kısa bir başlangıç akışı karşılayacak.' : ' Koçun danışan alanı davetini birazdan gönderecek.') + '</p><p class="kucuk ey-alt"><a href="#/giris">Danışan alanına giriş</a></p></section>');
      } catch (e) { hata(e); } };
  };
  N.EKRANLAR.ok = async function (token) {
    N.yukleniyor();
    var r; try { r = await Api.cagir('onKesif', { token: token }); } catch (e) { acikSayfa('<section class="kart ey-kart"><h1>Bağlantı açılamadı</h1><p>' + h(e.message) + '</p></section>'); return; }
    var ciz = function (gonderildi) {
      acikSayfa('<section class="kart ey-kart">' + (gonderildi ? '<span class="ey-isaret" aria-hidden="true">' + N.IK.onay + '</span><h1>Teşekkürler, ' + h(r.ad) + '</h1><p>Yanıtların koçuna ulaştı; görüşmemiz senin gündeminle başlayacak.</p>' :
        '<h1>Merhaba ' + h(r.ad) + '</h1><p>Görüşmemizden önce üç kısa soru. Zorunlu değil; aklına geldiği kadar yaz.</p><form id="ok-form">' + r.sorular.map(function (q) { return '<label for="ok-' + q.kod + '">' + h(q.metin) + '</label><textarea id="ok-' + q.kod + '" name="' + q.kod + '" rows="3">' + h((r.yanitlar || {})[q.kod] || '') + '</textarea>'; }).join('') +
        '<div class="dugmeler"><button type="submit">Gönder</button></div></form>') + '<p class="kucuk ey-alt">' + h(r.koc) + ' · NOTISELF</p></section>');
      var f = el('#ok-form'); if (f) f.onsubmit = async function (ev) { ev.preventDefault(); var y = {}; r.sorular.forEach(function (q) { y[q.kod] = f[q.kod].value; });
        try { r = await Api.cagir('onKesif', { token: token, yanitlar: y }); ciz(true); } catch (e) { hata(e); } };
    };
    ciz(false);
  };
  N.EKRANLAR.ot = async function (token) {
    N.yukleniyor();
    var r; try { r = await Api.cagir('oturum', { token: token }); } catch (e) { acikSayfa('<section class="kart ey-kart"><h1>Oturum sayfası açılamadı</h1><p>' + h(e.message) + '</p></section>'); return; }
    var anahtar = 'ns_ot_' + token.split('.')[0], durum = {}; try { durum = JSON.parse(localStorage.getItem(anahtar) || '{}'); } catch (e) { durum = {}; }
    var olcek = function (ad) { var d = ''; for (var i = 1; i <= 10; i++) d += '<label class="olcek-d"><input type="radio" name="' + ad + '" value="' + i + '"><span>' + i + '</span></label>'; return '<div class="olcek">' + d + '</div>'; };
    var ciz = function () {
      acikSayfa('<section class="teklif-kahraman"><span class="logo"><span class="noti">NOTI</span><span class="self">SELF</span></span><span class="goz">' + h(r.kurum) + '</span><h1>' + h(r.ad || r.tur) + '</h1><p>' + h(N.tarih(r.tarih_saat, true)) + '</p></section>' +
        '<section class="kart"><h2>1. Katılımım</h2>' + (durum.katilim ? '<p>Teşekkürler ' + h(durum.katilim) + ', katılımın kaydedildi.</p>' :
          '<form id="ot-kat"><label for="ot-kim">E-posta ya da telefon</label><input id="ot-kim" name="kim" autocomplete="email" placeholder="ornek@sirket.com"><div class="dugmeler"><button type="submit">Katıldım</button></div></form>') + '</section>' +
        '<section class="kart"><h2>2. Oturum nasıldı?</h2><p class="kucuk">Anonim: kimliğin değerlendirmeyle birlikte tutulmaz; kuruma yalnızca en az 3 yanıtın ortalaması gösterilir.</p>' + (durum.deg ? '<p>Değerlendirmen alındı. Teşekkürler.</p>' :
          '<form id="ot-deg"><fieldset class="soru"><legend>Bu oturum bana faydalı oldu</legend>' + olcek('fayda') + '<p class="kucuk olcek-uc"><span>Hiç</span><span>Çok</span></p></fieldset>' +
          '<fieldset class="soru"><legend>Öğrendiklerimi işte uygulayabilirim</legend>' + olcek('uygulama') + '<p class="kucuk olcek-uc"><span>Hiç</span><span>Kesinlikle</span></p></fieldset>' +
          '<label for="ot-yorum">Tek cümleyle (isteğe bağlı)</label><input id="ot-yorum" name="yorum" maxlength="300"><div class="dugmeler"><button type="submit">Gönder</button></div></form>') + '</section>' +
        '<p class="kucuk ey-alt">' + h(r.koc) + ' · NOTISELF · Fark Et. Yönet. Dönüştür.</p>');
      var fk = el('#ot-kat'); if (fk) fk.onsubmit = async function (ev) { ev.preventDefault(); try { var x = await Api.cagir('oturum', { token: token, islem: 'katilim', kim: fk.kim.value }); durum.katilim = x.katilim; localStorage.setItem(anahtar, JSON.stringify(durum)); ciz(); } catch (e) { hata(e); } };
      var fd = el('#ot-deg'); if (fd) fd.onsubmit = async function (ev) { ev.preventDefault(); var a = fd.querySelector('[name=fayda]:checked'), b = fd.querySelector('[name=uygulama]:checked');
        if (!a || !b) { bildir('İki soruya da puan ver.'); return; }
        try { await Api.cagir('oturum', { token: token, islem: 'degerlendir', fayda: Number(a.value), uygulama: Number(b.value), yorum: fd.yorum.value }); durum.deg = true; localStorage.setItem(anahtar, JSON.stringify(durum)); ciz(); } catch (e) { hata(e); } };
    };
    ciz();
  };

  // ---------- Ana sayfa ----------
  N.EKRANLAR.p = async function () {
    if (N.rol() === 'Kurum' || N.rol() === 'Antrenör') return kurumEkrani();
    N.yukleniyor();
    var r; try { r = await yukle(N.tazele()); } catch (e) { E.innerHTML = '<div class="kart"><p>' + h(e.message) + '</p><div class="dugmeler"><button class="ikincil" id="cik">Çıkış yap</button></div></div>'; el('#cik').onclick = cikis; return; }
    var o = r.ozet, d = o.danisan, ad = r.kullanici.ad || (veliMi() ? '' : (d.hitap || d.ad_soyad.split(' ')[0]));
    var IK2 = N.IK;
    var sonraki = o.seanslar[0];
    var prog = o.programlar.filter(function (p) { return p.durum === 'Aktif'; })[0] || o.programlar[0];
    var bf = bekleyenFormlar(), bo = bekleyenOnaylar();
    var acikEylem = o.eylemler.filter(function (e) { return e.durum === 'Açık'; });
    var bugunS = N.bugun();
    var altYazi = veliMi() ? h(d.ad_soyad) + ' için koçluk süreci' : 'Koçluk yolculuğunda bugün';
    if (sonraki && String(sonraki.tarih_saat).slice(0, 10) === bugunS) altYazi = 'Bugün ' + h(N.saat(sonraki.tarih_saat)) + "'" + (veliMi() ? 'de seans var.' : 'de seansın var.') + (bf.length ? (veliMi() ? ' Bekleyen bir form da var.' : ' Hazırlık formun bir dakikanı alır.') : '');
    var s = '<section class="kahraman"><span class="ust-yazi">' + h(N.GUN_TAM[new Date().getDay()]) + ', ' + new Date().getDate() + ' ' + h(N.AY_TAM[new Date().getMonth()]) + '</span>' +
      '<h1>Merhaba' + (ad ? ' ' + h(ad) : '') + '</h1><p>' + altYazi + '</p>' + kisiSecici() + '</section>';
    // Başlangıç adımları: bitene kadar en üstte
    var bas = o.baslangic && !o.baslangic.bitti ? o.baslangic : null;
    if (bas) s += baslangicKarti(bas);
    // Sıradaki seans (üste binen kart)
    var formIlk = bf[0];
    s += '<section class="kart' + (bas ? '' : ' ust-kart') + '">' + (sonraki ? '<div class="kart-bas"><span class="goz">Sıradaki seans</span><span class="etiket">' + h(N.tarih(sonraki.tarih_saat)) + '</span></div>' +
      '<p class="tarih-buyuk">' + h(N.GUN_TAM[N.tarihNesne(sonraki.tarih_saat).getDay()]) + ', ' + h(N.tarihNesne(sonraki.tarih_saat).getDate() + ' ' + N.AY_TAM[N.tarihNesne(sonraki.tarih_saat).getMonth()]) + ' · ' + h(N.saat(sonraki.tarih_saat)) + '</p>' +
      '<p class="kucuk" style="margin:0">' + h([sonraki.tur, sonraki.yontem, sonraki.yer, sonraki.sure_dk ? sonraki.sure_dk + ' dk' : ''].filter(Boolean).join(' · ')) + '</p>' +
      (formIlk ? '<div class="iki-dugme" style="grid-template-columns:1fr"><a class="dugme altin" href="#/p-form/' + h(formIlk.gorev_id) + '">' + h(formIlk.baslik) + '</a></div>' : '') +
      '<div class="dugmeler"><button type="button" class="metin-d" id="ics-seans">Takvimime ekle</button></div>'
      : '<span class="goz">Sıradaki seans</span><p class="bos" style="margin:.4rem 0 0">Planlı seans yok. Randevu için koçunla iletişime geçebilirsin.</p>') + '</section>';
    // Program halkası
    if (prog) {
      var hak = N.sayi(prog.seans_hakki), kul = N.sayi(prog.kullanilan);
      s += '<section class="kart prog-kart">' + N.halka(hak ? kul / hak : 0, 92, 8, '<b style="font-size:1.2rem">' + kul + '/' + hak + '</b><span>seans</span>', { etiket: hak + ' seansın ' + kul + ' tanesi yapıldı' }) +
        '<div class="ana"><span class="kucuk">' + (veliMi() ? 'Program' : 'Programın') + '</span><b>' + h(prog.ad || prog.urun_kodu) + '</b>' +
        (prog.gecerlilik_bitis ? '<span class="kucuk">Geçerlilik ' + h(N.tarih(prog.gecerlilik_bitis)) + '</span>' : '') + N.patika(prog.seans_hakki, prog.kullanilan) + '</div></section>';
    }
    // Bekleyenler
    var bekleyen = bf.map(function (g) { return '<a class="ik-satir" href="#/p-form/' + h(g.gorev_id) + '"><span class="ik-kutu altin">' + IK2.dosya + '</span><div class="ana"><b>' + h(g.baslik) + '</b><span class="kucuk">Form' + (g.son_tarih ? ' · son tarih ' + h(N.tarih(g.son_tarih)) : '') + '</span></div><span class="ok">' + IK2.ok + '</span></a>'; }).join('') +
      bo.map(function (b) { return '<a class="ik-satir" href="#/p-onay/' + h(b.kod) + '"><span class="ik-kutu">' + IK2.onay + '</span><div class="ana"><b>' + h(b.baslik) + '</b><span class="kucuk">Onayın bekleniyor</span></div><span class="ok">' + IK2.ok + '</span></a>'; }).join('');
    s += '<section class="kart"><div class="kart-bas"><h2>' + (veliMi() ? 'Sizi bekleyenler' : 'Seni bekleyenler') + '</h2><span class="kucuk">' + (bf.length + bo.length || '') + '</span></div>' + (bekleyen || '<p class="bos">Şu an bekleyen bir şey yok.</p>') + '</section>';
    if (o.nabiz) s += nabizKarti(o.nabiz);
    if (o.hedefler && o.hedefler.hedefler.length) s += hedeflerimKarti(o.hedefler);
    if (!veliMi()) {
      var tumE = o.eylemler.filter(function (e) { return e.durum !== 'Vazgeçildi'; }), tamE = tumE.filter(function (e) { return e.durum === 'Tamamlandı'; }).length;
      s += '<section class="kart"><div class="kart-bas"><h2>Eylem planın</h2><a class="kucuk" href="#/p-eylemler">Tümü</a></div>' +
        (tumE.length ? '<div class="cizgi-ilerleme"><i style="width:' + Math.round(tamE / tumE.length * 100) + '%"></i></div><p class="kucuk" style="margin:.2rem 0 .3rem">' + tamE + ' / ' + tumE.length + ' tamamlandı</p>' : '') +
        (acikEylem.length ? acikEylem.slice(0, 3).map(function (e) {
          return '<div class="kontrol"><button class="kutu" data-tamam="' + h(e.eylem_id) + '" aria-label="Tamamladım: ' + h(e.ne) + '"></button><div class="ana"><b style="font-weight:500">' + h(e.ne) + '</b><span class="kucuk" style="display:block">' + (e.bitis_tarihi ? 'Bitiş ' + h(N.tarih(e.bitis_tarihi)) : 'Açık') + '</span></div></div>';
        }).join('') : '<p class="bos">Açık eylem yok.</p><div class="dugmeler"><a class="dugme ikincil kucuk-d" href="#/p-eylemler">Eylem ekle</a></div>') + '</section>';
    }
    var cocuk = !veliMi() && o.danisan.alti18 === 'E';
    document.body.classList.toggle('sporcu-modu', cocuk);
    if (o.mac && !veliMi()) s += '<section class="kart mac-giris"><div class="kart-bas"><h2>Maç günü</h2>' + gorur('Yalnız sen ve koçun') + '</div><p class="kucuk">Maç öncesi rutinin ve maç sonrası üç soru tek ekranda.</p><a class="dugme altin" href="#/p-mac">Maç günü modunu aç</a></section>';
    if (o.guc && o.guc.yonler.length) s += gucKarti(o.guc, cocuk);
    if (veliMi() && o.donus) s += donusKarti(o.donus);
    if (veliMi() && o.mac && o.mac.kayitlar.length) s += '<section class="kart"><h2>' + h(o.danisan.hitap || o.danisan.ad_soyad.split(' ')[0]) + ' sizinle paylaştı</h2>' + o.mac.kayitlar.map(macSatiri).join('') + '</section>';
    if (o.etkinlikler && o.etkinlikler.length) s += etkinlikKarti(o.etkinlikler);
    if (o.gunluk) s += '<section class="kart fyd-giris"><div class="kart-bas"><h2>Fark Et · Yönet · Dönüştür</h2>' + gorur('Yalnız sen; istersen koçun') + '</div><p class="kucuk">Bugün neyi fark ettin? Üç kısa satır yeter.</p><a class="dugme ikincil" href="#/p-gunluk">Günlüğüme yaz</a>' + (o.gunluk.length ? '<span class="kucuk" style="display:block;margin-top:.4rem">' + o.gunluk.length + ' kayıt</span>' : '') + '</section>';
    if (veliMi()) s += '<section class="kart"><details><summary><b>Neyi neden göremiyorum?</b></summary><p class="kucuk">Koçluk, çocuğunuzun kendini güvenle ifade edebildiği bir alan olduğunda işe yarar. Bu yüzden seans içerikleri, günlükleri ve form yanıtları yalnızca çocuğunuz paylaşmayı seçerse size görünür.</p><p class="kucuk">Takvim, onaylar, ödemeler ve veli formları her zaman sizde. Çocuğunuzun güvenliğiyle ilgili ciddi bir durum olursa koçunuz sizinle doğrudan iletişime geçer.</p><p class="kucuk">Gelişimi merak ettiğinizde en iyi kaynak, çocuğunuzla kuracağınız sohbet: haftalık dönüş yolu soruları bunun için.</p></details></section>';
    if (o.seanslar.length > 1) s += '<section class="kart"><h2>Planlı seanslar</h2>' + o.seanslar.slice(1).map(seansSatiri).join('') + '</section>';
    if (!veliMi()) s += '<section class="alinti"><span class="goz" style="color:#C9D0DE">Hatırlatma</span><p>Bu yolculuğun kaptanı sensin; koçun yolunu aydınlatan navigasyon.</p></section>';
    s += '<p class="kucuk alt-not">' + h(r.kullanici.eposta) + ' · <button class="metin-d" id="cik">Çıkış yap</button></p>';
    E.innerHTML = s;
    kisiSeciciBagla(N.EKRANLAR.p);
    el('#cik').onclick = cikis;
    hepsi('[data-tamam]').forEach(function (b) { b.onclick = async function () { try { await Api.cagir('eylemGuncelle', { eylem_id: b.dataset.tamam, durum: 'Tamamlandı' }); bildir('Harika, eylem tamamlandı.'); N.EKRANLAR.p(); } catch (e) { hata(e); } }; });
    nabizBagla(el('#nb-form'), function (v) { return Api.cagir('nabizKaydet', Object.assign({ danisan_id: P.secili }, v)); }, function (r) { bildir(r.mesaj || 'Kaydedildi.'); N.EKRANLAR.p(); });
    var ic = el('#ics-seans'); if (ic && sonraki) ic.onclick = function () { N.icsIndir('NOTISELF seansı', sonraki.tarih_saat, sonraki.sure_dk, sonraki.yer || sonraki.yontem); };
    var gp = el('#guc-paylas'); if (gp) gp.onchange = async function () { try { await Api.cagir('gucPaylas', { danisan_id: P.secili, paylas: gp.checked }); bildir(gp.checked ? 'Güçlü yön kartın velinle paylaşıldı.' : 'Paylaşım kapatıldı.'); } catch (e) { gp.checked = !gp.checked; hata(e); } };
    etkinlikBagla(N.EKRANLAR.p);
  };

  // ---------- ortak parçalar ----------
  var GOZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg>';
  function gorur(kim) { return '<span class="gorur" title="Bunu kim görür">' + GOZ + h(kim) + '</span>'; }
  function gucKarti(g, cocuk) {
    return '<section class="kart guc-kart"><div class="kart-bas"><span class="goz">' + (veliMi() ? h(P.ozet.danisan.hitap || P.ozet.danisan.ad_soyad.split(' ')[0]) + ' · güçlü yönleri' : 'Güçlü yönlerim') + '</span>' + (veliMi() ? '' : gorur(cocuk ? (g.paylas ? 'Sen, koçun ve velin' : 'Sen ve koçun') : 'Sen ve koçun')) + '</div>' +
      '<div class="guc-cipler">' + g.yonler.map(function (y) { return '<span>' + h(y) + '</span>'; }).join('') + '</div>' + (g.cumle ? '<p class="guc-cumle">' + h(g.cumle) + '</p>' : '') +
      (cocuk ? '<label class="satir-onay"><input type="checkbox" id="guc-paylas"' + (g.paylas ? ' checked' : '') + '> Velimle paylaş</label>' : '') + '</section>';
  }
  function donusKarti(d) {
    return '<section class="kart donus-kart"><div class="kart-bas"><h2>Dönüş yolu soruları</h2><span class="kucuk">bu hafta</span></div><p class="kucuk">Antrenman ya da maç dönüşü sohbet için; hepsini sormanız gerekmez.</p>' +
      '<ol class="donus-liste">' + d.sorular.map(function (q) { return '<li>' + h(q) + '</li>'; }).join('') + '</ol><p class="donus-ipucu">' + h(d.ipucu) + '</p></section>';
  }
  function macSatiri(m) { return '<div class="satir"><div class="ana"><b>' + h(N.tarih(m.tarih)) + (m.etkinlik ? ' · ' + h(m.etkinlik) : '') + '</b><span class="kucuk">' + h([m.iyi ? 'İyi giden: ' + m.iyi : '', m.ogrendim ? 'Öğrendiğim: ' + m.ogrendim : '', m.sonraki ? 'Sıradaki adım: ' + m.sonraki : ''].filter(Boolean).join(' · ')) + '</span></div><span class="etiket">' + h(m.his) + '/10</span></div>'; }
  function etkinlikKarti(l) {
    return '<section class="kart"><h2>Etkinlikler</h2>' + l.map(function (e) {
      return '<div class="etkinlik-satir"><b>' + h(e.tur) + ' · ' + h(N.tarih(e.tarih_saat, true)) + '</b><span class="kucuk" style="display:block">' + h([e.ad, e.yer || e.yontem, e.sure_dk ? e.sure_dk + ' dk' : ''].filter(Boolean).join(' · ')) + '</span><div class="dugmeler">' +
        (e.kayitli ? '<span class="etiket yesil">Kayıtlı</span><button type="button" class="metin-d" data-evaz="' + h(e.seans_id) + '">Vazgeç</button>' : '<button type="button" class="kucuk-d" data-ekay="' + h(e.seans_id) + '">Katılacağım</button>') +
        '<button type="button" class="metin-d" data-eics="' + h(e.seans_id) + '">Takvimime ekle</button></div></div>';
    }).join('') + '</section>';
  }
  function etkinlikBagla(yenile) {
    hepsi('[data-ekay],[data-evaz]').forEach(function (b) { b.onclick = async function () { try { var r = await Api.cagir('etkinlikKayit', { danisan_id: P.secili, seans_id: b.dataset.ekay || b.dataset.evaz, vazgec: !!b.dataset.evaz }); bildir(r.kayitli ? 'Kaydın alındı.' : 'Vazgeçtin.'); yenile(); } catch (e) { hata(e); } }; });
    hepsi('[data-eics]').forEach(function (b) { b.onclick = function () { var e = (P.ozet.etkinlikler || []).filter(function (x) { return x.seans_id === b.dataset.eics; })[0]; if (e) N.icsIndir('NOTISELF · ' + e.tur, e.tarih_saat, e.sure_dk, e.yer); }; });
  }

  // ---------- Ayarlarım: bildirim tercihi ve görünüm (danışan, veli, kurum, antrenör) ----------
  function ayarlarim(b) {
    b = b || 'Tümü';
    return '<section class="kart" id="ayarlarim"><h2>Bildirimlerim</h2>' + [['Tümü', 'Hepsi', 'Yeni form ve kaynak bildirimleri ile hatırlatmalar'], ['Önemli', 'Yalnız önemli', 'Yeni form, kaynak ve belge bildirimleri; hatırlatma yok'], ['Kapalı', 'Kapalı', 'Yalnız giriş kodu ve zorunlu e-postalar']].map(function (x) {
      return '<label class="secenek"><input type="radio" name="bildirim" value="' + x[0] + '"' + (b === x[0] ? ' checked' : '') + '> <b>' + x[1] + '</b><span class="kucuk" style="display:block">' + x[2] + '</span></label>'; }).join('') + '</section>' + N.gorunumKarti();
  }
  function ayarlarimBagla() {
    hepsi('#ayarlarim [name=bildirim]').forEach(function (r) { r.onchange = async function () { try { await Api.cagir('bildirimTercihi', { bildirim: r.value }); bildir('Bildirim tercihin kaydedildi.'); } catch (e) { hata(e); } }; });
    N.gorunumBagla();
  }

  // ---------- Maç günü modu (sporcu) ----------
  N.EKRANLAR['p-mac'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    var m = P.ozet.mac; if (!m || veliMi()) { location.hash = '#/p'; return; }
    var his = ''; for (var i = 1; i <= 10; i++) his += '<label class="olcek-d"><input type="radio" name="his" value="' + i + '"><span>' + i + '</span></label>';
    E.innerHTML = '<section class="mac-kahraman"><span class="goz">Maç günü</span><h1>Sahaya hazırsın</h1>' + gorur('Yalnız sen ve koçun') + '</section>' +
      '<section class="kart"><h2>Maç öncesi rutinim</h2>' + (m.rutin.length ? '<ol class="rutin">' + m.rutin.map(function (r, i) { return '<li><button type="button" class="rutin-adim" data-ra="' + i + '" aria-pressed="false"><span class="no">' + (i + 1) + '</span><span>' + h(r) + '</span></button></li>'; }).join('') + '</ol><p class="kucuk">Yaptıkça dokun; işaretler yalnız bu ekranda kalır.</p>'
        : '<p class="bos">Rutinini koçunla birlikte oluşturacaksınız; hazır olunca burada görünür.</p>') + '</section>' +
      '<form class="kart" id="mac-form"><h2>Maç sonrası üç soru</h2><label for="mac-et">Maç ya da etkinlik</label><input id="mac-et" name="etkinlik" placeholder="Örn. Hafta sonu maçı">' +
      '<fieldset class="soru"><legend>Maçtan sonra kendini nasıl hissediyorsun?</legend><div class="olcek">' + his + '</div><p class="kucuk olcek-uc"><span>Çok kötü</span><span>Çok iyi</span></p></fieldset>' +
      '<label for="mac-iyi">Ne iyi gitti?</label><textarea id="mac-iyi" name="iyi" rows="2"></textarea><label for="mac-og">Ne öğrendim?</label><textarea id="mac-og" name="ogrendim" rows="2"></textarea><label for="mac-so">Sıradaki adımım ne?</label><textarea id="mac-so" name="sonraki" rows="2"></textarea>' +
      '<label class="satir-onay"><input type="checkbox" name="paylas"> Velimle paylaş</label><div class="dugmeler"><button type="submit">Kaydet</button></div></form>' +
      (m.kayitlar.length ? '<section class="kart"><h2>Önceki maçlarım</h2>' + m.kayitlar.map(macSatiri).join('') + '</section>' : '');
    hepsi('[data-ra]').forEach(function (b) { b.onclick = function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('yapildi', on); }; });
    el('#mac-form').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, hs = f.querySelector('[name=his]:checked');
      if (!hs) { bildir('Nasıl hissettiğine bir puan ver.'); return; }
      try { var r = await Api.cagir('macKaydet', { danisan_id: P.secili, etkinlik: f.etkinlik.value, his: Number(hs.value), iyi: f.iyi.value, ogrendim: f.ogrendim.value, sonraki: f.sonraki.value, paylas: f.paylas.checked }); bildir(r.mesaj || 'Kaydedildi.'); N.EKRANLAR['p-mac'](); } catch (e) { hata(e); } };
  };

  // ---------- Fark Et · Yönet · Dönüştür günlüğü ----------
  N.EKRANLAR['p-gunluk'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    if (veliMi()) { location.hash = '#/p'; return; }
    var l = P.ozet.gunluk || [];
    E.innerHTML = '<h1>Farkındalık defterim</h1><p class="form-aciklama">Fark Et · Yönet · Dönüştür. Bir anı, bir duyguyu ya da bir kararı üç kısa satırla yaz. Kayıtların yalnız sende; istediğini koçunla paylaşırsın.</p>' +
      '<form class="kart fyd-form" id="fyd"><label for="fyd-1"><span class="fyd">Fark et</span> Ne fark ettim?</label><textarea id="fyd-1" name="fark_et" rows="2" placeholder="Toplantıda sesimi kıstığımı fark ettim"></textarea>' +
      '<label for="fyd-2"><span class="fyd">Yönet</span> O an ne yaptım?</label><textarea id="fyd-2" name="yonet" rows="2" placeholder="Bir nefes aldım, soruyu yazdım"></textarea>' +
      '<label for="fyd-3"><span class="fyd">Dönüştür</span> Neyi farklı yapacağım?</label><textarea id="fyd-3" name="donustur" rows="2" placeholder="Bir sonraki toplantıda ilk 10 dakikada konuşacağım"></textarea>' +
      '<label class="satir-onay"><input type="checkbox" name="paylas"> Koçumla paylaş</label><div class="dugmeler"><button type="submit">Kaydet</button></div></form>' +
      (l.length ? '<section class="kart"><h2>Kayıtlarım</h2>' + l.map(function (x) {
        return '<div class="gunluk-kayit"><div class="kart-bas"><b class="kucuk">' + h(N.tarih(x.tarih)) + '</b><label class="satir-onay kucuk"><input type="checkbox" data-gp="' + h(x.kayit_id) + '"' + (x.paylas === 'E' ? ' checked' : '') + '> koçumla paylaş</label></div>' +
          (x.fark_et ? '<p><span class="fyd">Fark et</span>' + h(x.fark_et) + '</p>' : '') + (x.yonet ? '<p><span class="fyd">Yönet</span>' + h(x.yonet) + '</p>' : '') + (x.donustur ? '<p><span class="fyd">Dönüştür</span>' + h(x.donustur) + '</p>' : '') + '</div>';
      }).join('') + '</section>' : '');
    var taslak = 'ns_taslak_fyd'; try { var t0 = JSON.parse(localStorage.getItem(taslak) || '{}'); ['fark_et', 'yonet', 'donustur'].forEach(function (k) { if (t0[k]) el('#fyd')[k].value = t0[k]; }); } catch (e) { /* yok */ }
    el('#fyd').oninput = function () { var f = el('#fyd'); try { localStorage.setItem(taslak, JSON.stringify({ fark_et: f.fark_et.value, yonet: f.yonet.value, donustur: f.donustur.value })); } catch (e) { /* yer yok */ } };
    el('#fyd').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target;
      try { await Api.cagir('gunlukKaydet', { danisan_id: P.secili, fark_et: f.fark_et.value, yonet: f.yonet.value, donustur: f.donustur.value, paylas: f.paylas.checked }); localStorage.removeItem(taslak); bildir('Günlüğüne eklendi.'); N.EKRANLAR['p-gunluk'](); } catch (e) { hata(e); } };
    hepsi('[data-gp]').forEach(function (c) { c.onchange = async function () { try { await Api.cagir('gunlukPaylas', { kayit_id: c.dataset.gp, paylas: c.checked }); bildir(c.checked ? 'Koçunla paylaşıldı.' : 'Paylaşım kapatıldı.'); } catch (e) { c.checked = !c.checked; hata(e); } }; });
  };

  // ---------- Haftalık nabız ----------
  function olcekSatiri(ad, baslik, sol, sag, v) {
    var d = ''; for (var i = 1; i <= 10; i++) d += '<label class="olcek-d"><input type="radio" name="' + ad + '" value="' + i + '"' + (String(v) === String(i) ? ' checked' : '') + '><span>' + i + '</span></label>';
    return '<fieldset class="soru"><legend>' + baslik + '</legend><div class="olcek">' + d + '</div><p class="kucuk olcek-uc"><span>' + sol + '</span><span>' + sag + '</span></p></fieldset>';
  }
  function nabizFormu(onceki) {
    onceki = onceki || {};
    return '<form id="nb-form">' + olcekSatiri('enerji', 'Bu hafta enerjin nasıldı?', 'Çok düşük', 'Çok yüksek', onceki.enerji) +
      olcekSatiri('yakinlik', 'Hedefine ne kadar yakın hissediyorsun?', 'Çok uzak', 'Çok yakın', onceki.yakinlik) +
      '<label for="nb-not">Eklemek istediğin bir şey (isteğe bağlı)</label><input id="nb-not" name="not" maxlength="300" value="' + h(onceki.not || '') + '">' +
      '<div class="dugmeler"><button type="submit">' + (onceki.enerji ? 'Güncelle' : 'Kaydet') + '</button></div></form>';
  }
  function nabizKarti(nb) {
    if (nb.bu_hafta) return '<section class="kart nabiz-p"><div class="kart-bas"><h2>Bu haftanın nabzı</h2><span class="etiket yesil">Girildi</span></div><p class="kucuk" style="margin:0">Enerji ' + h(nb.bu_hafta.enerji) + '/10 · hedefe yakınlık ' + h(nb.bu_hafta.yakinlik) + '/10. Teşekkürler; koçun seansı buna göre hazırlar.</p></section>';
    return '<section class="kart nabiz-p"><div class="kart-bas"><h2>Haftalık nabız</h2><span class="kucuk">30 saniye</span></div>' + nabizFormu() + '<p class="kucuk">Yanıtını yalnızca koçun görür.</p></section>';
  }
  function nabizBagla(f, kaydet, sonra) {
    if (!f) return;
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      var e = f.querySelector('[name=enerji]:checked'), y = f.querySelector('[name=yakinlik]:checked');
      if (!e || !y) { bildir('İki soruya da bir puan ver.'); return; }
      try { sonra(await kaydet({ enerji: Number(e.value), yakinlik: Number(y.value), not: f.not.value })); } catch (er) { hata(er); }
    };
  }
  N.EKRANLAR.nb = async function (token) {
    N.yukleniyor();
    var ciz = function (r, kaydedildi) {
      E.innerHTML = '<section class="kart ey-kart nb-kart">' + (kaydedildi ? '<span class="ey-isaret" aria-hidden="true">' + N.IK.onay + '</span><h1>Teşekkürler' + (r.ad ? ', ' + h(r.ad) : '') + '</h1><p>Bu haftanın nabzı kaydedildi: enerji ' + h(r.bu_hafta.enerji) + '/10, hedefe yakınlık ' + h(r.bu_hafta.yakinlik) + '/10.</p><p class="kucuk">Değiştirmek istersen aşağıdan yeniden kaydedebilirsin.</p>'
        : '<h1>Merhaba' + (r.ad ? ' ' + h(r.ad) : '') + '</h1><p>İki soru, yaklaşık 30 saniye.</p>') + nabizFormu(r.bu_hafta) +
        '<p class="kucuk ey-alt"><a href="#/p">Danışan alanına git</a>' + (r.koc ? ' · ' + h(r.koc) : '') + '</p></section>';
      nabizBagla(el('#nb-form'), function (v) { return Api.cagir('nabizYanit', Object.assign({ token: token }, v)); }, function (x) { bildir('Kaydedildi.'); ciz(x, true); });
    };
    try { var r = await Api.cagir('nabizYanit', { token: token }); ciz(r, !!r.bu_hafta); }
    catch (e) { E.innerHTML = '<section class="kart ey-kart"><h1>Bağlantı açılamadı</h1><p>' + h(e.message) + '</p><p class="kucuk ey-alt"><a href="#/p">Danışan alanına git</a></p></section>'; }
  };

  // ---------- Hedeflerim (Hedef Ulaşma Ölçeği) ----------
  function hedeflerimKarti(g) {
    var AL = { '2': 'seviye_p2', '1': 'seviye_p1', '0': 'seviye_0', '-1': 'seviye_m1', '-2': 'seviye_m2' };
    var yaz = function (v) { return (Number(v) > 0 ? '+' : '') + Number(v); };
    return '<section class="kart"><div class="kart-bas"><h2>Hedeflerim</h2><span class="kucuk">0 = beklenen düzey</span></div>' + g.hedefler.map(function (x, i) {
      var simdi = [x.son, x.ara, x.baslangic].filter(function (v) { return v !== '' && v !== undefined && v !== null; })[0];
      return '<div class="gas-hedef"><b>' + (i + 1) + '. ' + h(x.baslik) + '</b><div class="gas-merdiven p">' + ['2', '1', '0', '-1', '-2'].map(function (lv) {
        return '<div class="gas-bas' + (lv === '0' ? ' sifir' : '') + (String(simdi) === lv ? ' simdi' : '') + '"><span class="no">' + yaz(lv) + '</span><span class="ana">' + h(x[AL[lv]] || '—') + '</span>' + (String(simdi) === lv ? '<span class="im"><i class="gas-im son">Şu an</i></span>' : '') + '</div>';
      }).join('') + '</div></div>';
    }).join('') + '<p class="kucuk">Koçunla birlikte ara ve son değerlendirmede işaretlenir.</p></section>';
  }

  function baslangicKarti(b) {
    var sira = b.adimlar.filter(function (a) { return !a.tamam && !a.bilgi; })[0];
    var yuzde = b.toplam ? Math.round(b.tamam / b.toplam * 100) : 0;
    var li = b.adimlar.map(function (a, i) {
      var c = a.tamam ? 'tamam' : a === sira ? 'sira' : '';
      var alt = a.bekliyor ? 'Bildirdin; koç onayı bekleniyor.' : a.aciklama;
      var git = a.tamam || a.bilgi ? '' : a.dis ? '<a class="dugme kucuk-d' + (a === sira ? '' : ' ikincil') + '" href="' + h(a.dis) + '" target="_blank" rel="noopener">Randevu al</a>' : '<a class="dugme kucuk-d' + (a === sira ? '' : ' ikincil') + '" href="' + h(a.link) + '">' + (a === sira ? 'Başla' : 'Aç') + '</a>';
      return '<li class="' + c + '"><span class="no" aria-hidden="true">' + (a.tamam ? N.IK.onay : i + 1) + '</span><div class="ana"><b>' + h(a.baslik) + '</b><span class="kucuk">' + h(alt) + '</span></div>' + git + '</li>';
    }).join('');
    return '<section class="kart ust-kart basla-kart"><div class="kart-bas"><span class="goz">Başlangıç</span><span class="etiket altin">' + b.tamam + ' / ' + b.toplam + '</span></div>' +
      '<h2>' + (!b.tamam ? 'Birkaç adımda hazırız' : b.tamam / b.toplam >= 0.6 ? 'Az kaldı' : 'Devam edelim') + '</h2><div class="cizgi-ilerleme" role="progressbar" aria-valuenow="' + yuzde + '" aria-valuemin="0" aria-valuemax="100" aria-label="Başlangıç adımları"><i style="width:' + yuzde + '%"></i></div>' +
      '<ol class="basla-adimlar">' + li + '</ol>' + (sira ? '<p class="kucuk" style="margin:.6rem 0 0">Yarım bırakırsan kaldığın yerden devam edersin.</p>' : '') + '</section>';
  }

  async function cikis() { try { await Api.cagir('cikis'); } catch (e) { /* yine de çık */ } Api.cikis(); localStorage.removeItem('notiself_rol'); localStorage.removeItem('ns_p_secili'); location.hash = '#/giris'; }

  // ---------- Formlar ----------
  N.EKRANLAR['p-formlar'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    var g = P.ozet.gorevler, bek = g.filter(function (x) { return x.durum === 'Bekliyor'; }), tam = g.filter(function (x) { return x.durum === 'Tamamlandı'; });
    var satir = function (x) { return '<a class="satir bag" href="#/p-form/' + h(x.gorev_id) + '"><div class="ana"><b>' + h(x.baslik) + '</b><span class="kucuk">' + (x.durum === 'Tamamlandı' ? 'Gönderildi ' + h(N.tarih(x.gonderim, true)) : x.son_tarih ? 'Son tarih ' + h(N.tarih(x.son_tarih)) : 'Doldurulmayı bekliyor') + '</span></div>' + (x.durum === 'Tamamlandı' ? '<span class="etiket yesil">Gönderildi</span>' : '<span class="dugme kucuk-d">Doldur</span>') + '</a>'; };
    var s = '<h1>Formlar</h1>' + kisiSecici() + '<section class="kart"><h2>Bekleyen</h2>' + (bek.length ? bek.map(satir).join('') : '<p class="bos">Bekleyen form yok.</p>') + '</section>' +
      (tam.length ? '<section class="kart"><h2>Gönderilenler</h2>' + tam.slice().reverse().map(satir).join('') + '</section>' : '');
    if (veliMi()) s += '<section class="kart"><h2>' + h(P.ozet.danisan.hitap || P.ozet.danisan.ad_soyad.split(' ')[0]) + ' sizinle paylaştı</h2>' + (P.ozet.paylasilan.length ? P.ozet.paylasilan.map(function (x) {
      return '<div class="gorev"><div class="satir"><div class="ana"><b>' + h(x.baslik) + '</b><span class="kucuk">' + h(N.tarih(x.gonderim, true)) + '</span></div><button class="kucuk-d ikincil" data-pay="' + h(x.gorev_id) + '">Aç</button></div><div class="yanit-alan" id="pa-' + h(x.gorev_id) + '"></div></div>';
    }).join('') : '<p class="bos">Paylaşılan yanıt yok. Çocuğunuz kendi formlarını isterse sizinle paylaşabilir.</p>') + '</section>';
    E.innerHTML = s;
    kisiSeciciBagla(N.EKRANLAR['p-formlar']);
    hepsi('[data-pay]').forEach(function (b) { b.onclick = async function () { var a = el('#pa-' + b.dataset.pay); if (a.innerHTML) { a.innerHTML = ''; return; } try { var r = await Api.cagir('yanitGor', { gorev_id: b.dataset.pay }); a.innerHTML = N.yanitGorunum(r.sorular, r.yanitlar); } catch (e) { hata(e); } }; });
  };

  function aralik(s) { var m = String(s || '1-10').match(/(\d+)-(\d+)/); return m ? [+m[1], +m[2]] : [1, 10]; }
  function alan(q, v) {
    var ad = 'q_' + q.soru_kodu, zor = q.zorunlu === 'E', id = 'f-' + q.soru_kodu.replace(/[^a-z0-9_]/gi, '_') + Math.random().toString(36).slice(2, 6);
    var etiket = '<label for="' + id + '">' + h(q.soru_metni) + (zor ? ' <span class="zorunlu" aria-label="zorunlu">*</span>' : '') + '</label>';
    if (q.tip === 'bolum') return '<h2 class="form-bolum">' + h(q.soru_metni) + '</h2>';
    if (q.tip === 'kisa') return '<div class="soru">' + etiket + '<input id="' + id + '" name="' + h(ad) + '" value="' + h(v) + '"' + (zor ? ' required' : '') + '></div>';
    if (q.tip === 'uzun') return '<div class="soru">' + etiket + '<textarea id="' + id + '" name="' + h(ad) + '" rows="3"' + (zor ? ' required' : '') + '>' + h(v) + '</textarea></div>';
    if (q.tip === 'tarih') return '<div class="soru">' + etiket + '<input type="date" id="' + id + '" name="' + h(ad) + '" value="' + h(String(v || '').slice(0, 10)) + '"></div>';
    if (q.tip === 'onay') return '<div class="soru onay-soru"><label class="satir-onay"><input type="checkbox" name="' + h(ad) + '" value="E"' + (v === 'E' ? ' checked' : '') + (zor ? ' required' : '') + '> ' + h(q.soru_metni) + '</label></div>';
    if (q.tip === 'coklu') {
      var mk = String(q.secenekler).match(/^(\d+)#/), secs = String(q.secenekler).replace(/^\d+#/, '').split('|'), sv = String(v || '').split(' | ');
      return '<fieldset class="soru" data-maks="' + (mk ? mk[1] : '') + '"><legend>' + h(q.soru_metni) + (zor ? ' <span class="zorunlu">*</span>' : '') + '</legend>' + secs.map(function (x) {
        return '<label class="secenek"><input type="checkbox" name="' + h(ad) + '" value="' + h(x) + '"' + (sv.indexOf(x) !== -1 ? ' checked' : '') + '> ' + h(x) + '</label>'; }).join('') + '</fieldset>';
    }
    if (q.tip === 'olcek') {
      var a = aralik(q.secenekler), dug = '', uc = String(q.secenekler || '').split('|');
      for (var i = a[0]; i <= a[1]; i++) dug += '<label class="olcek-d"><input type="radio" name="' + h(ad) + '" value="' + i + '"' + (String(v) === String(i) ? ' checked' : '') + (zor && i === a[0] ? ' required' : '') + '><span>' + i + '</span></label>';
      return '<fieldset class="soru"><legend>' + h(q.soru_metni) + (zor ? ' <span class="zorunlu">*</span>' : '') + '</legend><div class="olcek">' + dug + '</div>' + (uc.length === 3 ? '<p class="kucuk olcek-uc"><span>' + h(uc[1]) + '</span><span>' + h(uc[2]) + '</span></p>' : a[1] === 5 ? '<p class="kucuk olcek-uc"><span>Hiç katılmıyorum</span><span>Tamamen katılıyorum</span></p>' : '') + '</fieldset>';
    }
    if (q.tip === 'tek') return '<fieldset class="soru"><legend>' + h(q.soru_metni) + (zor ? ' <span class="zorunlu">*</span>' : '') + '</legend>' + String(q.secenekler).split('|').map(function (x, i) {
      return '<label class="secenek"><input type="radio" name="' + h(ad) + '" value="' + h(x) + '"' + (v === x ? ' checked' : '') + (zor && i === 0 ? ' required' : '') + '> ' + h(x) + '</label>'; }).join('') + '</fieldset>';
    return '';
  }

  N.EKRANLAR['p-form'] = async function (gorevId) {
    N.yukleniyor();
    var r = await Api.cagir('formGetir', { gorev_id: gorevId });
    if (r.yanitlar) { // gönderilmiş: salt okunur
      E.innerHTML = '<h1>' + h(r.baslik) + '</h1><section class="kart"><p class="kucuk">' + h(N.tarih(r.gorev.gonderim, true)) + ' tarihinde gönderildi. Değiştirmek istediğin bir şey olursa koçuna yazabilirsin.</p>' + N.yanitGorunum(r.sorular, r.yanitlar) + '</section>';
      return;
    }
    var anahtar = 'ns_taslak_f_' + gorevId, taslak = {};
    try { taslak = JSON.parse(localStorage.getItem(anahtar) || '{}'); } catch (e) { taslak = {}; }
    var deger = function (q) { return taslak[q.soru_kodu] !== undefined ? taslak[q.soru_kodu] : (r.on_doldur[q.soru_kodu] || ''); };
    var s = '<h1>' + h(r.baslik) + '</h1>' + (r.kim ? '<p class="form-kim">Sporcu / danışan: <b>' + h(r.kim) + '</b></p>' : '') + '<p class="form-aciklama">' + h(r.aciklama) + '</p>';
    if (r.saglik_gizli) s += '<p class="not-kutu">Sağlık soruları, özel nitelikli veriler için açık rıza verdiğinde bu formda görünür. <a href="#/p-belgeler">Onaylara git</a></p>';
    s += '<form id="pf" class="kart form-doldur" novalidate>' + r.sorular.map(function (q) { return alan(q, deger(q)); }).join('') +
      (r.paylasim_sorulur ? '<div class="soru paylas"><label class="satir-onay"><input type="checkbox" name="_paylas" value="E"> Bu yanıtları velimle paylaşmak istiyorum</label><p class="kucuk">İşaretlemezsen yanıtlarını yalnızca koçun görür.</p></div>' : '') +
      '<p class="kucuk">Yazdıkların bu cihazda taslak olarak saklanır; gönderdiğinde koçuna iletilir.</p><div class="dugmeler"><button type="submit">Formu gönder</button></div></form>';
    E.innerHTML = s;
    var f = el('#pf');
    var oku = function () { var o = {}; Array.prototype.forEach.call(f.elements, function (x) { if (!x.name || x.name.indexOf('q_') !== 0) return; var k = x.name.slice(2); if (x.type === 'checkbox' && x.closest('[data-maks]')) { if (o[k] === undefined) o[k] = ''; if (x.checked) o[k] = o[k] ? o[k] + ' | ' + x.value : x.value; } else if ((x.type === 'radio' || x.type === 'checkbox')) { if (x.checked) o[k] = x.value; else if (o[k] === undefined && x.type === 'checkbox') o[k] = ''; } else o[k] = x.value; }); return o; };
    var zaman; f.addEventListener('input', function () { clearTimeout(zaman); zaman = setTimeout(function () { try { localStorage.setItem(anahtar, JSON.stringify(oku())); } catch (e) { /* yer yok */ } }, 400); });
    f.addEventListener('change', function (ev) {
      var fs = ev.target.closest && ev.target.closest('[data-maks]');
      if (fs && fs.dataset.maks && ev.target.checked && fs.querySelectorAll('input:checked').length > Number(fs.dataset.maks)) { ev.target.checked = false; bildir('En fazla ' + fs.dataset.maks + ' madde seçebilirsin.'); } try { localStorage.setItem(anahtar, JSON.stringify(oku())); } catch (e) { /* yer yok */ } });
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      var y = oku(), eksik = r.sorular.filter(function (q) { return q.zorunlu === 'E' && q.tip !== 'bolum' && (!y[q.soru_kodu] || (q.tip === 'onay' && y[q.soru_kodu] !== 'E')); });
      if (eksik.length) { bildir('Lütfen işaretli zorunlu alanları doldur.'); var ilk = f.querySelector('[name="q_' + CSS.escape(eksik[0].soru_kodu) + '"]'); if (ilk) { ilk.focus(); ilk.scrollIntoView({ block: 'center' }); } return; }
      try {
        var sonuc = await Api.cagir('formGonder', { gorev_id: gorevId, yanitlar: y, paylas: !!(f._paylas && f._paylas.checked) });
        localStorage.removeItem(anahtar); bildir(sonuc.mesaj || 'Form gönderildi.'); location.hash = N.rol && N.rol() === 'Koç' && sonuc.danisan_id ? '#/danisan/' + sonuc.danisan_id : '#/p';
      } catch (e) { hata(e); }
    };
  };

  // ---------- Eylemler (yalnız danışan) ----------
  N.EKRANLAR['p-eylemler'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    if (veliMi()) { location.hash = '#/p'; return; }
    var l = P.ozet.eylemler.slice().sort(function (a, b) { var s = { 'Açık': 0, 'Ertelendi': 1, 'Tamamlandı': 2 }; return (s[a.durum] || 0) - (s[b.durum] || 0) || (a.bitis_tarihi < b.bitis_tarihi ? -1 : 1); });
    var bugunS = N.bugun();
    var acikSay = l.filter(function (e) { return e.durum === 'Açık'; }).length, tamamSay = l.filter(function (e) { return e.durum === 'Tamamlandı'; }).length, top = l.filter(function (e) { return e.durum !== 'Vazgeçildi'; }).length;
    var s = '<div class="sayfa-bas"><h1>Eylem planım</h1></div><p class="form-aciklama">Seanslarda belirlediğin adımlar. Tamamladıklarını işaretle, engel çıktıysa kısa bir not düş; bir sonraki seansta birlikte bakarız.</p>' +
      (top ? '<section class="ozet-koyu koyu">' + N.halka(tamamSay / top, 72, 7, '<b style="font-size:1rem">' + tamamSay + '/' + top + '</b>', { iz: 'rgba(255,255,255,.16)', etiket: top + ' eylemin ' + tamamSay + ' tanesi tamamlandı' }) +
        '<div><span>Eylemlerin</span><b>' + (acikSay ? acikSay + ' açık adım' : 'Hepsi tamam') + '</b><span>Sıradaki seansta birlikte bakacağız.</span></div></section>' : '') +
      (l.length ? l.map(function (e) {
        var gec = e.durum === 'Açık' && e.bitis_tarihi && e.bitis_tarihi < bugunS;
        var detay = [['Neden', e.neden], ['Nasıl', e.nasil], ['Nerede', e.nerede], ['Ne zaman', e.ne_zaman], ['Kimlerle', e.kimlerle], ['Önem', e.onem_1_10 ? e.onem_1_10 + '/10' : ''], ['Süre', e.tahmini_sure], ['Olası engeller', e.engeller], ['Engel', e.engel_turu], ['Eğer… o zaman', e.eger_o_zaman]]
          .filter(function (x) { return x[1]; }).map(function (x) { return '<p class="kucuk"><b>' + x[0] + ':</b> ' + h(x[1]) + '</p>'; }).join('');
        var bitti = e.durum === 'Tamamlandı';
        return '<section class="kart eylem-kart' + (bitti ? ' bitti' : '') + '"><div class="eylem-ust"><button class="kutu' + (bitti ? ' dolu' : '') + '" data-d="' + (bitti ? 'Açık' : 'Tamamlandı') + '" data-e="' + h(e.eylem_id) + '" aria-label="' + (bitti ? 'Yeniden aç: ' : 'Tamamladım: ') + h(e.ne) + '">' + (bitti ? N.IK.onay : '') + '</button>' +
          '<div class="ana"><b>' + h(e.ne) + '</b><span class="kucuk">' + h([e.alan, e.bitis_tarihi ? 'bitiş ' + N.tarih(e.bitis_tarihi) : ''].filter(Boolean).join(' · ')) + '</span></div>' +
          '<span class="etiket ' + (bitti ? 'yesil' : gec ? 'kirmizi' : '') + '">' + h(gec ? 'Süresi geçti' : e.durum) + '</span></div>' +
          (detay ? '<details><summary class="kucuk">Ayrıntılar</summary>' + detay + '</details>' : '') +
          '<div class="dugmeler">' +
          (e.durum === 'Açık' ? '<button class="kucuk-d ikincil" data-ert="' + h(e.eylem_id) + '">Erteledim</button>' : '') + '<button class="kucuk-d ikincil" data-not="' + h(e.eylem_id) + '">Not</button>' +
          (e.bitis_tarihi && e.durum !== 'Tamamlandı' ? '<button class="kucuk-d ikincil" data-eyics="' + h(e.eylem_id) + '">Takvime</button>' : '') + '</div>' +
          '<form class="engel-form" id="ef-' + h(e.eylem_id) + '" hidden><p class="kucuk"><b>Engel kartı.</b> Ertelemek de öğrenmenin parçası. Ne engel oldu, bir dahaki sefere ne yapacaksın?</p>' +
          '<div class="cipler engel-tur">' + ['Zaman', 'Enerji', 'Motivasyon', 'Başkaları', 'Belirsizlik', 'Diğer'].map(function (x) { return '<label class="cip"><input type="radio" name="engel_turu" value="' + x + '"> ' + x + '</label>'; }).join('') + '</div>' +
          '<label>Eğer … o zaman …</label><input name="eger_o_zaman" placeholder="Eğer akşam yorgun olursam, o zaman sabah 10 dakika ayıracağım" value="' + h(e.eger_o_zaman || '') + '">' +
          '<label>Yeni tarih</label><input type="date" name="bitis_tarihi"><div class="dugmeler"><button class="kucuk-d" type="submit">Kaydet</button><button class="kucuk-d ikincil" type="button" data-efk="' + h(e.eylem_id) + '">Vazgeç</button></div></form>' +
          '<form class="not-form" id="nf-' + h(e.eylem_id) + '" hidden><textarea name="danisan_notu" rows="2" placeholder="Nasıl gitti, ne zorladı?">' + h(e.danisan_notu === 'Danışan ekledi' ? '' : e.danisan_notu) + '</textarea><div class="dugmeler"><button class="kucuk-d" type="submit">Notu kaydet</button></div></form></section>';
      }).join('') : '<section class="kart"><p class="bos">Henüz eylem yok. Seansta belirlediğiniz adımlar burada görünür; kendin de ekleyebilirsin.</p></section>') +
      '<section class="kart"><details id="ye"><summary>+ Yeni eylem ekle</summary><form id="yef">' +
      '<p class="kucuk">İpucu: Eylem somut, ölçülebilir ve tarihli olsun. 3 saatten uzun sürecekse küçük adımlara böl; "Atmam gereken ilk adım ne?" diye sor.</p>' +
      '<label>Alan</label><select name="alan"><option>Profesyonel</option><option>Kişisel</option></select>' +
      '<label>Ne yapacağım? <span class="zorunlu">*</span></label><input name="ne" required>' +
      '<label>Neden yapacağım? (değer, amaç, vizyona uygunluk)</label><textarea name="neden" rows="2"></textarea>' +
      '<label>Nasıl yapacağım?</label><textarea name="nasil" rows="2"></textarea>' +
      '<div class="iki"><div><label>Nerede?</label><input name="nerede"></div><div><label>Ne zaman?</label><input name="ne_zaman"></div></div>' +
      '<div class="iki"><div><label>Kimlerle?</label><input name="kimlerle"></div><div><label>Ne kadar önemli? (1-10)</label><input name="onem_1_10" type="number" min="1" max="10"></div></div>' +
      '<div class="iki"><div><label>Ne kadar sürecek?</label><input name="tahmini_sure"></div><div><label>Bitiş tarihi</label><input name="bitis_tarihi" type="date"></div></div>' +
      '<label>Neler engel olabilir?</label><textarea name="engeller" rows="2"></textarea>' +
      '<div class="dugmeler"><button type="submit">Eylemi ekle</button></div></form></details></section>';
    E.innerHTML = s;
    hepsi('[data-d]').forEach(function (b) { b.onclick = async function () { try { await Api.cagir('eylemGuncelle', { eylem_id: b.dataset.e, durum: b.dataset.d }); bildir(b.dataset.d === 'Tamamlandı' ? 'Harika, eylem tamamlandı.' : 'Güncellendi.'); N.EKRANLAR['p-eylemler'](); } catch (e) { hata(e); } }; });
    hepsi('[data-not]').forEach(function (b) { b.onclick = function () { var f = el('#nf-' + b.dataset.not); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('textarea').focus(); }; });
    hepsi('[data-ert]').forEach(function (b) { b.onclick = function () { var f = el('#ef-' + b.dataset.ert); f.hidden = !f.hidden; }; });
    hepsi('[data-efk]').forEach(function (b) { b.onclick = function () { el('#ef-' + b.dataset.efk).hidden = true; }; });
    hepsi('.engel-form').forEach(function (f) { f.onsubmit = async function (ev) { ev.preventDefault(); var tur = f.querySelector('[name=engel_turu]:checked');
      if (!tur) { bildir('Engelin türünü seç.'); return; }
      var v = { eylem_id: f.id.slice(3), durum: 'Ertelendi', engel_turu: tur.value, eger_o_zaman: f.eger_o_zaman.value }; if (f.bitis_tarihi.value) v.bitis_tarihi = f.bitis_tarihi.value;
      try { await Api.cagir('eylemGuncelle', v); bildir('Kaydedildi. Bir sonraki seansta birlikte bakarız.'); N.EKRANLAR['p-eylemler'](); } catch (e) { hata(e); } }; });
    hepsi('[data-eyics]').forEach(function (b) { b.onclick = function () { var e = l.filter(function (x) { return x.eylem_id === b.dataset.eyics; })[0]; if (e) N.icsIndir(e.ne, e.bitis_tarihi, 0, '', e.nasil || ''); }; });
    hepsi('.not-form').forEach(function (f) { f.onsubmit = async function (ev) { ev.preventDefault(); try { await Api.cagir('eylemGuncelle', { eylem_id: f.id.slice(3), danisan_notu: f.danisan_notu.value }); bildir('Not kaydedildi.'); f.hidden = true; } catch (e) { hata(e); } }; });
    el('#yef').onsubmit = async function (ev) { ev.preventDefault(); var v = N.formVeri(ev.target); v.danisan_id = P.secili; try { await Api.cagir('eylemEkle', v); bildir('Eylem eklendi.'); N.EKRANLAR['p-eylemler'](); } catch (e) { hata(e); } };
  };

  // ---------- Ödemeler ----------
  function taksitAdi(x) { return /^\d+$/.test(String(x.taksit_no)) ? x.taksit_no + '. taksit' : x.taksit_no; }
  N.EKRANLAR['p-odemeler'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    var o = P.ozet, bugunS = N.bugun(), bilgi = o.odeme_bilgi;
    var toplam = 0, odenen = 0; o.odemeler.forEach(function (x) { toplam += N.sayi(x.tahsil_edilecek); if (x.durum === 'Ödendi') odenen += N.sayi(x.tahsil_edilecek); });
    var acik = o.odemeler.filter(function (x) { return x.durum === 'Bekliyor' || x.durum === 'Gecikti'; });
    var s = '<h1>Ödemeler</h1>' + kisiSecici();
    if (!o.odemeler.length) { E.innerHTML = s + '<section class="kart"><p class="bos">Kayıtlı ödeme planı yok.</p></section>'; kisiSeciciBagla(N.EKRANLAR['p-odemeler']); return; }
    s += '<section class="kart"><dl class="ozet-liste"><div><dt>Toplam</dt><dd class="para">' + N.para(toplam) + '</dd></div><div><dt>Ödenen</dt><dd class="para">' + N.para(odenen) + '</dd></div><div><dt>Kalan</dt><dd class="para">' + N.para(toplam - odenen) + '</dd></div></dl></section>';
    if (bilgi && acik.length) s += '<section class="kart iban-kart"><h2>Ödeme bilgisi</h2><dl class="iban"><div><dt>IBAN</dt><dd id="iban">' + h(bilgi.iban) + '</dd></div>' + (bilgi.hesap_sahibi ? '<div><dt>Alıcı</dt><dd>' + h(bilgi.hesap_sahibi) + '</dd></div>' : '') + '</dl>' +
      (bilgi.not ? '<p class="kucuk">' + h(bilgi.not) + '</p>' : '') + '<div class="dugmeler"><button type="button" class="ikincil kucuk-d" id="iban-kopya">IBAN\'ı kopyala</button></div>' +
      (o.odeme_bildirebilir ? '<p class="kucuk">Ödemeyi yaptıktan sonra ilgili taksitte "Ödedim"e dokun; istersen dekontu ekle.</p>' : '') + '</section>';
    s += '<section class="kart"><h2>Ödeme planı</h2>' + o.odemeler.map(function (x) {
      var gec = (x.durum === 'Bekliyor' || x.durum === 'Gecikti') && x.vade < bugunS, bild = x.durum === 'Bildirildi', bitti = x.durum === 'Ödendi';
      var alt = bitti ? 'Ödendi ' + N.tarih(x.tahsil_tarihi || x.vade) : bild ? 'Bildirdin ' + N.tarih(x.bildirim_tarihi, true) + '; koç onayı bekleniyor' : 'Vade ' + N.tarih(x.vade);
      var et = bitti ? ['yesil', 'Ödendi'] : bild ? ['altin', 'Onay bekliyor'] : gec ? ['kirmizi', 'Gecikti'] : ['', 'Bekliyor'];
      var dugme = o.odeme_bildirebilir && (x.durum === 'Bekliyor' || x.durum === 'Gecikti') && N.sayi(x.tahsil_edilecek) > 0;
      var fat = x.fatura ? '<div class="od-dugme"><button type="button" class="kucuk-d ikincil" data-fat="' + h(x.odeme_id) + '">Faturayı indir' + (x.esmm_no ? ' (' + h(x.esmm_no) + ')' : '') + '</button></div>' : '';
      return '<div class="odeme-satir"><div class="od-ust"><b>' + h(x.program) + ', ' + h(taksitAdi(x)) + '</b><span class="para">' + N.para(Math.abs(N.sayi(x.tahsil_edilecek))) + '</span></div><div class="od-alt"><span class="kucuk">' + h(alt) + '</span>' +
        '<span class="etiket ' + et[0] + '">' + et[1] + '</span></div>' + fat +
        (dugme ? '<div class="od-dugme"><button type="button" class="kucuk-d" data-odedim="' + h(x.odeme_id) + '">Ödedim</button></div>' +
          '<form class="odedim-form" id="odf-' + h(x.odeme_id) + '" hidden><label for="odd-' + h(x.odeme_id) + '">Dekont (isteğe bağlı)</label><input type="file" id="odd-' + h(x.odeme_id) + '" name="dosya" accept="application/pdf,image/*">' +
          '<label for="odn-' + h(x.odeme_id) + '">Not (isteğe bağlı)</label><input id="odn-' + h(x.odeme_id) + '" name="not" maxlength="300" placeholder="Örneğin: farklı hesaptan gönderdim">' +
          '<div class="dugmeler"><button type="submit" class="kucuk-d">Bildir</button><button type="button" class="ikincil kucuk-d" data-vazgec="' + h(x.odeme_id) + '">Vazgeç</button></div></form>' : '') + '</div>';
    }).join('') + '</section><p class="kucuk">Fatura (e-SMM) ödeme onaylandıktan sonra kesilir. Sorun olursa koçuna yazabilirsin.</p>';
    E.innerHTML = s; kisiSeciciBagla(N.EKRANLAR['p-odemeler']);
    hepsi('[data-fat]').forEach(function (b) { b.onclick = function () { N.dosyaIndir('faturaIndir', { odeme_id: b.dataset.fat }); }; });
    var kopya = el('#iban-kopya'); if (kopya) kopya.onclick = function () { var t = (bilgi.iban || '').replace(/\s+/g, ''); try { navigator.clipboard.writeText(t).then(function () { bildir('IBAN kopyalandı.'); }, function () { bildir(t); }); } catch (e) { bildir(t); } };
    hepsi('[data-odedim]').forEach(function (b) { b.onclick = function () { var f = el('#odf-' + b.dataset.odedim); f.hidden = false; b.parentNode.hidden = true; }; });
    hepsi('[data-vazgec]').forEach(function (b) { b.onclick = function () { el('#odf-' + b.dataset.vazgec).hidden = true; el('[data-odedim="' + b.dataset.vazgec + '"]').parentNode.hidden = false; }; });
    hepsi('.odedim-form').forEach(function (f) { f.onsubmit = async function (ev) {
      ev.preventDefault();
      var id = f.id.slice(4), veri = { odeme_id: id, not: f.not.value };
      try {
        if (f.dosya.files[0]) veri.dosya = await dekontHazirla(f.dosya.files[0]);
        var r = await Api.cagir('odemeBildir', veri); bildir(r.mesaj || 'Bildirildi.'); N.EKRANLAR['p-odemeler']();
      } catch (e) { hata(e); }
    }; });
  };
  // Fotoğraf dekontu 1800 px'e küçültülür (kota ve hız); PDF ve HEIC olduğu gibi gider (en çok 5 MB)
  function dekontHazirla(file) {
    return new Promise(function (coz, red) {
      var oku = function (blob, mime) { var r = new FileReader(); r.onload = function () { coz({ ad: file.name, mime: mime, base64: String(r.result).split(',')[1] }); }; r.onerror = function () { red(new Error('Dosya okunamadı.')); }; r.readAsDataURL(blob); };
      var kucult = /^image\/(jpeg|png|webp)$/.test(file.type);
      if (!kucult) { if (file.size > 5 * 1024 * 1024) { red(new Error('Dekont en fazla 5 MB olabilir.')); return; } oku(file, file.type || 'application/pdf'); return; }
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var o = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * o); c.height = Math.round(img.height * o); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (!b) { oku(file, file.type); return; } oku(b, 'image/jpeg'); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); oku(file, file.type); };
      img.src = url;
    });
  }

  // ---------- E-postadaki "Yaptım / Erteledim" (girişsiz) ----------
  N.EKRANLAR.ey = async function (token) {
    var parca = location.hash.slice(2).split('?')[0].split('/'), karar = parca[2] === 'T' || parca[2] === 'E' ? parca[2] : '';
    N.yukleniyor();
    var ciz = function (r, mesaj) {
      if (r.durum !== 'Tamamlandı' && r.durum !== 'Ertelendi') {
        E.innerHTML = '<section class="kart ey-kart"><h1>Bu adım nasıl gidiyor?</h1><p><b>' + h(r.ne) + '</b>' + (r.bitis_tarihi ? '<br><span class="kucuk">Bitiş ' + h(N.tarih(r.bitis_tarihi)) + '</span>' : '') + '</p>' +
          '<div class="iki-dugme"><button type="button" data-k="T">Yaptım</button><button type="button" class="ikincil" data-k="E">Erteledim</button></div><p class="kucuk ey-alt"><a href="#/p">Danışan alanına git</a></p></section>';
        hepsi('[data-k]').forEach(function (b) { b.onclick = async function () { try { ciz(await Api.cagir('eylemYanit', { token: token, karar: b.dataset.k })); } catch (e) { hata(e); } }; });
        return;
      }
      var yapti = r.durum === 'Tamamlandı';
      E.innerHTML = '<section class="kart ey-kart"><span class="ey-isaret' + (yapti ? '' : ' ertele') + '" aria-hidden="true">' + (yapti ? N.IK.onay : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></svg>') + '</span>' +
        '<h1>' + (mesaj || 'Kaydedildi') + '</h1><p><b>' + h(r.ne) + '</b><br>' + (yapti ? 'Yaptım olarak işaretlendi. Tebrikler' + (r.ad ? ', ' + h(r.ad) : '') + '.' : 'Ertelendi olarak işaretlendi. Engel neydi? Kısa bir not bırakırsan bir sonraki seansta birlikte bakarız.') + '</p>' +
        '<form id="ey-not"><label for="ey-n">' + (yapti ? 'Nasıl gitti? (isteğe bağlı)' : 'Not (isteğe bağlı)') + '</label><textarea id="ey-n" name="not" rows="3" maxlength="1000">' + h(r.not || '') + '</textarea><div class="dugmeler"><button type="submit">Notu gönder</button></div></form>' +
        '<p class="kucuk"><button type="button" class="metin-d" id="ey-degis">' + (yapti ? 'Yanlış oldu, ertelendi olarak değiştir' : 'Aslında yaptım') + '</button></p>' +
        '<p class="kucuk ey-alt"><a href="#/p">Danışan alanına git</a>' + (r.koc ? ' · ' + h(r.koc) : '') + '</p></section>';
      el('#ey-not').onsubmit = async function (ev) { ev.preventDefault(); try { var x = await Api.cagir('eylemYanit', { token: token, not: ev.target.not.value }); bildir('Notun iletildi.'); ciz(x, 'Teşekkürler'); } catch (e) { hata(e); } };
      el('#ey-degis').onclick = async function () { try { ciz(await Api.cagir('eylemYanit', { token: token, karar: yapti ? 'E' : 'T' })); } catch (e) { hata(e); } };
    };
    try { ciz(await Api.cagir('eylemYanit', { token: token, karar: karar })); }
    catch (e) { E.innerHTML = '<section class="kart ey-kart"><h1>Bağlantı açılamadı</h1><p>' + h(e.message) + '</p><p class="kucuk ey-alt"><a href="#/p">Danışan alanına git</a></p></section>'; }
  };

  // ---------- Belgeler ve onaylar ----------
  N.EKRANLAR['p-belgeler'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    var o = P.ozet;
    var s = '<h1>Belgeler</h1>' + kisiSecici();
    if (o.onaylar.length) s += '<section class="kart"><h2>Onaylar</h2>' + o.onaylar.map(function (b) {
      return '<a class="satir bag" href="#/p-onay/' + h(b.kod) + '"><div class="ana"><b>' + h(b.baslik) + '</b><span class="kucuk">' + (b.tamam ? 'Yanıtladın; istersen değiştirebilirsin' : 'Okuyup yanıtlaman bekleniyor') + '</span></div><span class="etiket ' + (b.tamam ? 'yesil' : 'altin') + '">' + (b.tamam ? 'Tamam' : 'Bekliyor') + '</span></a>';
    }).join('') + '</section>';
    else if (o.danisan.alti18 === 'E' && !veliMi()) s += '<section class="kart"><p class="bos">Onayları velin veriyor.</p></section>';
    var kut = o.kutuphane || [];
    s += '<section class="kart"><h2>Kaynaklar</h2>' + (kut.length || o.kaynaklar.length ? kut.map(function (k) {
      var alt = h([k.aciklama, N.tarih(k.tarih)].filter(Boolean).join(' · '));
      var ic = '<div class="ana"><b>' + h(k.ad) + '</b><span class="kucuk">' + alt + '</span></div>' + (k.acildi ? '<span class="kucuk">' + (k.tur === 'Bağlantı' ? 'Aç' : 'İndir') + '</span>' : '<span class="etiket altin">Yeni</span>');
      return k.tur === 'Bağlantı' ? '<a class="satir bag" href="' + h(k.url) + '" target="_blank" rel="noopener" data-kbag="' + h(k.paylasim_id) + '">' + ic + '</a>' : '<button type="button" class="satir bag satir-dugme" data-kdos="' + h(k.paylasim_id) + '">' + ic + '</button>';
    }).join('') + o.kaynaklar.map(function (k) {
      return k.drive_dosya_id ? '<button type="button" class="satir bag satir-dugme" data-bi="' + h(k.belge_id) + '"><div class="ana"><b>' + h(k.ad) + '</b><span class="kucuk">' + h([k.tur, k.tarih ? N.tarih(k.tarih) : ''].filter(Boolean).join(', ')) + '</span></div><span class="kucuk">İndir</span></button>' : '';
    }).join('') : '<p class="bos">Koçunun seninle paylaştığı kitapçık, rehber ve belgeler burada görünür.</p>') + '</section>';
    s += '<section class="kart seffaf-kart"><details><summary><b>Teknoloji ve verilerin</b></summary>' +
      '<p class="kucuk">Bu alan Google altyapısında çalışır: kayıtların koçunun Google hesabındaki korumalı bir tabloda, belgelerin Google Drive\'da tutulur; e-postalar Gmail\'den gider. Seans notlarını yalnızca koçun görür.</p>' +
      '<p class="kucuk">Yapay zekâ (Google Gemini) yalnızca yurt dışı aktarım ve özel nitelikli veri onayı verdiysen, koçunun seans hazırlığı ve özet taslaklarında kullanılır. Adın, iletişim bilgilerin, sağlık yanıtların ve gizli notlar gönderilmez; taslaklar koçunun kontrolünden geçer. Danışan alanında yapay zekâ yoktur.</p>' +
      '<p class="kucuk">Form hatırlatmaları, haftalık nabız ve eylem takibi e-postaları otomatik gider; istemezsen koçuna söylemen yeterli. Ayrıntılar Aydınlatma Metni\'nde; onaylarını bu sayfadan istediğin zaman değiştirebilirsin.</p></details></section>';
    s += ayarlarim(o.bildirim);
    E.innerHTML = s; kisiSeciciBagla(N.EKRANLAR['p-belgeler']);
    ayarlarimBagla();
    hepsi('[data-bi]').forEach(function (b) { b.onclick = function () { N.belgeAc(b.dataset.bi); }; });
    hepsi('[data-kbag]').forEach(function (a) { a.addEventListener('click', function () { Api.cagir('kaynakAc', { paylasim_id: a.dataset.kbag }).catch(function () {}); }); });
    hepsi('[data-kdos]').forEach(function (b) { b.onclick = function () { N.dosyaIndir('kaynakAc', { paylasim_id: b.dataset.kdos }); }; });
  };

  N.EKRANLAR['p-onay'] = async function (kod, q) {
    var basladan = q && q.b === '1';
    N.yukleniyor(); if (!P) await yukle();
    var b = await Api.cagir('belgeMetni', { danisan_id: P.secili, kod: kod });
    var once = (P.ozet.onaylar.filter(function (x) { return x.kod === kod; })[0] || {}).kararlar || {};
    var s = '<h1>' + h(b.baslik) + '</h1>' + (veliMi() ? '<p class="kucuk">' + h(P.ozet.danisan.ad_soyad) + ' adına veli olarak yanıtlıyorsunuz.</p>' : '') +
      (b.ozet ? '<section class="kart"><h2>Programın</h2><p class="metin-on">' + h(b.ozet) + '</p></section>' : '') +
      '<section class="kart"><div class="belge-metin" tabindex="0">' + h(b.metin) + '</div></section><form id="of" class="kart">';
    b.maddeler.forEach(function (m) {
      var k = once[m.kod] ? once[m.kod].karar : '';
      if (m.tur === 'zorunlu') s += '<div class="soru"><label class="satir-onay"><input type="checkbox" name="' + h(m.kod) + '" value="Onaylıyorum"' + (k === 'Onaylıyorum' ? ' checked' : '') + ' required> ' + h(m.metin) + '</label></div>';
      else s += '<fieldset class="soru"><legend class="metin-on">' + h(m.metin) + '</legend><label class="secenek"><input type="radio" name="' + h(m.kod) + '" value="Onaylıyorum"' + (k === 'Onaylıyorum' ? ' checked' : '') + ' required> Onay veriyorum</label><label class="secenek"><input type="radio" name="' + h(m.kod) + '" value="Onaylamıyorum"' + (k === 'Onaylamıyorum' ? ' checked' : '') + '> Onay vermiyorum</label></fieldset>';
    });
    s += '<p class="kucuk">Verdiğin onayı istediğin zaman değiştirebilir ya da geri çekebilirsin. Seçimin tarih ve saatiyle kaydedilir.</p><div class="dugmeler"><button type="submit">Kaydet</button></div></form>';
    E.innerHTML = s;
    el('#of').onsubmit = async function (ev) {
      ev.preventDefault();
      var f = ev.target, kararlar = {}, eksik = false;
      b.maddeler.forEach(function (m) {
        if (m.tur === 'zorunlu') kararlar[m.kod] = f[m.kod].checked ? 'Onaylıyorum' : 'Onaylamıyorum';
        else { var sec = f.querySelector('input[name="' + m.kod + '"]:checked'); if (!sec) eksik = true; else kararlar[m.kod] = sec.value; }
      });
      if (eksik) { bildir('Her madde için bir seçim yap.'); return; }
      try { await Api.cagir('onayVer', { danisan_id: P.secili, kod: kod, kararlar: kararlar }); bildir('Kaydedildi. Teşekkürler.'); location.hash = basladan ? '#/p' : '#/p-belgeler'; } catch (e) { hata(e); }
    };
  };

  window.Portal = { menu: menu };
})();
