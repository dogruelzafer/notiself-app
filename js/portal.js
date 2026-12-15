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
        '<p class="kucuk">Her kart için oyuncu başına yaklaşık 45 saniye yeterli. Gözlemleriniz yalnızca koça ulaşır.</p></section>';
    } else {
      var ilk = true;
      progs.forEach(function (p) {
        var gor = [];
        (p.araclar || []).forEach(function (a) { a.alanlar.forEach(function (x) { if (!x.gizli && x.on !== null && x.on !== undefined && x.son !== null && x.son !== undefined && x.son !== '') gor.push(N.sayi(x.son) - N.sayi(x.on)); }); });
        var gelisim = gor.length ? gor.reduce(function (t, x) { return t + x; }, 0) / gor.length : null;
        var stat = [[p.katilimci || 0, 'katılımcı'], [N.sayi(p.kullanilan) + ' / ' + N.sayi(p.seans_hakki), 'oturum yapıldı']];
        if (p.katilim_orani !== null && p.katilim_orani !== undefined) stat.push(['%' + p.katilim_orani, 'katılım']);
        if (gelisim !== null) stat.push([(gelisim > 0 ? '+' : '') + virgul(gelisim), 'ortalama gelişim']);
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
      s += '<div class="izgara"><div><section class="kart"><h2>Belgeler</h2>' + (r.belgeler.length ? r.belgeler.map(function (b) {
        return '<button type="button" class="ik-satir satir-dugme" data-bi="' + h(b.belge_id) + '"><span class="ik-kutu">' + N.IK.dosya + '</span><div class="ana"><b>' + h(b.ad) + '</b><span class="kucuk">' + h([b.tur, b.tarih ? N.tarih(b.tarih) : ''].filter(Boolean).join(' · ')) + '</span></div><span class="etiket">İndir</span></button>';
      }).join('') : '<p class="bos">Henüz paylaşılan belge yok.</p>') + '</section></div>' +
        '<div><section class="kart"><h2>Ödeme planı</h2>' + (r.odemeler.length ? r.odemeler.map(function (o) {
        return '<div class="satir"><div class="ana"><b>' + (/^\d+$/.test(String(o.taksit_no)) ? h(o.taksit_no) + '. taksit' : h(o.taksit_no)) + ' · ' + h(N.tarih(o.vade)) + '</b><span class="kucuk">' + h(N.para(o.tutar_kdv_haric)) + ' + KDV ' + h(N.para(o.kdv)) + (N.sayi(o.stopaj) ? ' − stopaj ' + h(N.para(o.stopaj)) : '') + (o.esmm_no ? ' · e-SMM ' + h(o.esmm_no) : '') + '</span></div><span class="para">' + h(N.para(o.tahsil_edilecek)) + '</span>' + N.durumEtiketi(o.durum) + '</div>';
      }).join('') : '<p class="bos">Ödeme kaydı yok.</p>') + '</section></div></div>' +
        '<p class="kucuk gizlilik-not">Bireysel seans içerikleri ICF Etik Kuralları gereği kurumla paylaşılmaz. Ölçüm sonuçları yalnızca toplu olarak ve en az 3 kişi ölçüldüyse gösterilir.</p>';
    }
    s += '<div class="dugmeler"><button class="ikincil" id="cik">Çıkış yap</button></div>';
    E.innerHTML = s;
    el('#cik').onclick = cikis;
    hepsi('[data-kurum]').forEach(function (b) { b.onclick = function () { localStorage.setItem('ns_k_secili', b.dataset.kurum); kurumEkrani(); }; });
    hepsi('[data-bi]').forEach(function (b) { b.onclick = function () { N.belgeAc(b.dataset.bi); }; });
    if (N.grafikIpucuBagla) N.grafikIpucuBagla();
  }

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
    // Sıradaki seans (üste binen kart)
    var formIlk = bf[0];
    s += '<section class="kart ust-kart">' + (sonraki ? '<div class="kart-bas"><span class="goz">Sıradaki seans</span><span class="etiket">' + h(N.tarih(sonraki.tarih_saat)) + '</span></div>' +
      '<p class="tarih-buyuk">' + h(N.GUN_TAM[N.tarihNesne(sonraki.tarih_saat).getDay()]) + ', ' + h(N.tarihNesne(sonraki.tarih_saat).getDate() + ' ' + N.AY_TAM[N.tarihNesne(sonraki.tarih_saat).getMonth()]) + ' · ' + h(N.saat(sonraki.tarih_saat)) + '</p>' +
      '<p class="kucuk" style="margin:0">' + h([sonraki.tur, sonraki.yontem, sonraki.yer, sonraki.sure_dk ? sonraki.sure_dk + ' dk' : ''].filter(Boolean).join(' · ')) + '</p>' +
      (formIlk ? '<div class="iki-dugme" style="grid-template-columns:1fr"><a class="dugme altin" href="#/p-form/' + h(formIlk.gorev_id) + '">' + h(formIlk.baslik) + '</a></div>' : '')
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
    if (!veliMi()) {
      var tumE = o.eylemler.filter(function (e) { return e.durum !== 'Vazgeçildi'; }), tamE = tumE.filter(function (e) { return e.durum === 'Tamamlandı'; }).length;
      s += '<section class="kart"><div class="kart-bas"><h2>Eylem planın</h2><a class="kucuk" href="#/p-eylemler">Tümü</a></div>' +
        (tumE.length ? '<div class="cizgi-ilerleme"><i style="width:' + Math.round(tamE / tumE.length * 100) + '%"></i></div><p class="kucuk" style="margin:.2rem 0 .3rem">' + tamE + ' / ' + tumE.length + ' tamamlandı</p>' : '') +
        (acikEylem.length ? acikEylem.slice(0, 3).map(function (e) {
          return '<div class="kontrol"><button class="kutu" data-tamam="' + h(e.eylem_id) + '" aria-label="Tamamladım: ' + h(e.ne) + '"></button><div class="ana"><b style="font-weight:500">' + h(e.ne) + '</b><span class="kucuk" style="display:block">' + (e.bitis_tarihi ? 'Bitiş ' + h(N.tarih(e.bitis_tarihi)) : 'Açık') + '</span></div></div>';
        }).join('') : '<p class="bos">Açık eylem yok.</p><div class="dugmeler"><a class="dugme ikincil kucuk-d" href="#/p-eylemler">Eylem ekle</a></div>') + '</section>';
    }
    if (o.seanslar.length > 1) s += '<section class="kart"><h2>Planlı seanslar</h2>' + o.seanslar.slice(1).map(seansSatiri).join('') + '</section>';
    if (!veliMi()) s += '<section class="alinti"><span class="goz" style="color:#C9D0DE">Hatırlatma</span><p>Bu yolculuğun kaptanı sensin; koçun yolunu aydınlatan navigasyon.</p></section>';
    s += '<p class="kucuk alt-not">' + h(r.kullanici.eposta) + ' · <button class="metin-d" id="cik">Çıkış yap</button></p>';
    E.innerHTML = s;
    kisiSeciciBagla(N.EKRANLAR.p);
    el('#cik').onclick = cikis;
    hepsi('[data-tamam]').forEach(function (b) { b.onclick = async function () { try { await Api.cagir('eylemGuncelle', { eylem_id: b.dataset.tamam, durum: 'Tamamlandı' }); bildir('Harika, eylem tamamlandı.'); N.EKRANLAR.p(); } catch (e) { hata(e); } }; });
  };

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
        var detay = [['Neden', e.neden], ['Nasıl', e.nasil], ['Nerede', e.nerede], ['Ne zaman', e.ne_zaman], ['Kimlerle', e.kimlerle], ['Önem', e.onem_1_10 ? e.onem_1_10 + '/10' : ''], ['Süre', e.tahmini_sure], ['Olası engeller', e.engeller], ['Eğer… o zaman', e.eger_o_zaman]]
          .filter(function (x) { return x[1]; }).map(function (x) { return '<p class="kucuk"><b>' + x[0] + ':</b> ' + h(x[1]) + '</p>'; }).join('');
        var bitti = e.durum === 'Tamamlandı';
        return '<section class="kart eylem-kart' + (bitti ? ' bitti' : '') + '"><div class="eylem-ust"><button class="kutu' + (bitti ? ' dolu' : '') + '" data-d="' + (bitti ? 'Açık' : 'Tamamlandı') + '" data-e="' + h(e.eylem_id) + '" aria-label="' + (bitti ? 'Yeniden aç: ' : 'Tamamladım: ') + h(e.ne) + '">' + (bitti ? N.IK.onay : '') + '</button>' +
          '<div class="ana"><b>' + h(e.ne) + '</b><span class="kucuk">' + h([e.alan, e.bitis_tarihi ? 'bitiş ' + N.tarih(e.bitis_tarihi) : ''].filter(Boolean).join(' · ')) + '</span></div>' +
          '<span class="etiket ' + (bitti ? 'yesil' : gec ? 'kirmizi' : '') + '">' + h(gec ? 'Süresi geçti' : e.durum) + '</span></div>' +
          (detay ? '<details><summary class="kucuk">Ayrıntılar</summary>' + detay + '</details>' : '') +
          '<div class="dugmeler">' +
          (e.durum === 'Açık' ? '<button class="kucuk-d ikincil" data-d="Ertelendi" data-e="' + h(e.eylem_id) + '">Erteledim</button>' : '') + '<button class="kucuk-d ikincil" data-not="' + h(e.eylem_id) + '">Not</button></div>' +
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
    hepsi('.not-form').forEach(function (f) { f.onsubmit = async function (ev) { ev.preventDefault(); try { await Api.cagir('eylemGuncelle', { eylem_id: f.id.slice(3), danisan_notu: f.danisan_notu.value }); bildir('Not kaydedildi.'); f.hidden = true; } catch (e) { hata(e); } }; });
    el('#yef').onsubmit = async function (ev) { ev.preventDefault(); var v = N.formVeri(ev.target); v.danisan_id = P.secili; try { await Api.cagir('eylemEkle', v); bildir('Eylem eklendi.'); N.EKRANLAR['p-eylemler'](); } catch (e) { hata(e); } };
  };

  // ---------- Ödemeler ----------
  N.EKRANLAR['p-odemeler'] = async function () {
    N.yukleniyor(); await yukle(N.tazele());
    var o = P.ozet, bugunS = N.bugun();
    var toplam = 0, odenen = 0; o.odemeler.forEach(function (x) { toplam += N.sayi(x.tahsil_edilecek); if (x.durum === 'Ödendi') odenen += N.sayi(x.tahsil_edilecek); });
    var s = '<h1>Ödemeler</h1>' + kisiSecici() + (o.odemeler.length ? '<section class="kart"><dl class="ozet-liste"><div><dt>Toplam</dt><dd class="para">' + N.para(toplam) + '</dd></div><div><dt>Ödenen</dt><dd class="para">' + N.para(odenen) + '</dd></div><div><dt>Kalan</dt><dd class="para">' + N.para(toplam - odenen) + '</dd></div></dl></section>' +
      '<section class="kart"><h2>Ödeme planı</h2>' + o.odemeler.map(function (x) {
        var gec = x.durum !== 'Ödendi' && x.vade < bugunS;
        return '<div class="odeme-satir"><div class="od-ust"><b>' + h(x.program) + ', ' + (/^\d+$/.test(String(x.taksit_no)) ? h(x.taksit_no) + '. taksit' : h(x.taksit_no)) + '</b><span class="para">' + N.para(Math.abs(N.sayi(x.tahsil_edilecek))) + '</span></div><div class="od-alt"><span class="kucuk">' + (x.durum === 'Ödendi' ? 'Ödendi ' + h(N.tarih(x.tahsil_tarihi || x.vade)) : 'Vade ' + h(N.tarih(x.vade))) + '</span>' +
          '<span class="etiket ' + (x.durum === 'Ödendi' ? 'yesil' : gec ? 'kirmizi' : '') + '">' + h(x.durum === 'Ödendi' ? 'Ödendi' : gec ? 'Gecikti' : 'Bekliyor') + '</span></div></div>';
      }).join('') + '</section><p class="kucuk">Ödeme bilgisi ya da fatura için koçunla iletişime geçebilirsin.</p>' : '<section class="kart"><p class="bos">Kayıtlı ödeme planı yok.</p></section>');
    E.innerHTML = s; kisiSeciciBagla(N.EKRANLAR['p-odemeler']);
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
    s += '<section class="kart"><h2>Kaynaklar</h2>' + (o.kaynaklar.length ? o.kaynaklar.map(function (k) {
      return k.drive_dosya_id ? '<button type="button" class="satir bag satir-dugme" data-bi="' + h(k.belge_id) + '"><div class="ana"><b>' + h(k.ad) + '</b><span class="kucuk">' + h([k.tur, k.tarih ? N.tarih(k.tarih) : ''].filter(Boolean).join(', ')) + '</span></div><span class="kucuk">İndir</span></button>' : '';
    }).join('') : '<p class="bos">Koçunun seninle paylaştığı belgeler burada görünür.</p>') + '</section>';
    E.innerHTML = s; kisiSeciciBagla(N.EKRANLAR['p-belgeler']);
    hepsi('[data-bi]').forEach(function (b) { b.onclick = function () { N.belgeAc(b.dataset.bi); }; });
  };

  N.EKRANLAR['p-onay'] = async function (kod) {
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
      try { await Api.cagir('onayVer', { danisan_id: P.secili, kod: kod, kararlar: kararlar }); bildir('Kaydedildi. Teşekkürler.'); location.hash = '#/p-belgeler'; } catch (e) { hata(e); }
    };
  };

  window.Portal = { menu: menu };
})();
