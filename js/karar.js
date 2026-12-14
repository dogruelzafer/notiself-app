/*
 * NOTISELF karar ağacı motoru — Teknik Kütüphanesi'ndeki Karar_Agaci / Hesap mantığının birebir karşılığı.
 * Çevrimdışı çalışır; veri girişten sonra telefonda saklanır.
 *
 * secim: { profil, evre, gundem, sinyaller: [], yogunluk, imgeleme, beden, kirmizi, adaylar: true }
 */
(function (kok) {
  function icerir(alan, kod) { return !!kod && String(alan || '').indexOf(kod) !== -1; }

  function puanla(veri, secim) {
    var sinyaller = (secim.sinyaller || []).filter(Boolean).slice(0, 3);
    var agirlik = {};
    veri.kurallar.forEach(function (k) {
      if (sinyaller.indexOf(k.etiket) !== -1) agirlik[k.teknik] = (agirlik[k.teknik] || 0) + Number(k.agirlik || 0);
    });
    var yuksek = secim.yogunluk === 'Yüksek';
    return veri.teknikler.map(function (t, i) {
      var s = agirlik[t.kod] || 0;
      var ham = 2 * s + (icerir(t.gundem, secim.gundem) ? 2 : 0) + (icerir(t.evre, secim.evre) ? 1 : 0);
      var derinlik = Number(t.derinlik) || 1;
      var gizle =
        (secim.profil === 'SP' && t.alti18 === 'Hayır') ||
        (secim.profil === 'TK' && t.takim === 'Hayır') ||
        (yuksek && derinlik === 3) ||
        (secim.beden === 'Hayır' && t.beden === 'Evet') ||
        (secim.adaylar === false && t.durum === 'Aday') ||
        t.durum === 'Reddedildi';
      var duz = 0;
      if (secim.profil === 'SP' && t.alti18 === 'Uyarla') duz -= 1;
      if (secim.imgeleme === 'Hayır' && t.imgeleme === 'Evet') duz -= 3;
      if (yuksek && derinlik === 2) duz -= 2;
      if (yuksek && t.kod === 'T44') duz += 21;
      if (yuksek && t.kod === 'T43') duz += 20;
      return { teknik: t, sira: i, sinyal: s, puan: gizle ? -100 : ham + duz, gizli: gizle };
    });
  }

  function oner(veri, secim) {
    var sonuc = { kirmizi: null, oneriler: [], uyarilar: [], tumu: [] };
    if (secim.kirmizi && secim.kirmizi !== 'YOK') {
      sonuc.kirmizi = (veri.kirmizi_bayrak || []).filter(function (k) { return k.kod === secim.kirmizi; })[0] || { kod: secim.kirmizi };
      sonuc.uyarilar.push('Kırmızı bayrak: teknik önerisi durdu. Bu seansın notu yapay zekâya gönderilmez.');
      return sonuc;
    }
    var p = puanla(veri, secim);
    sonuc.tumu = p.slice().sort(function (a, b) { return b.puan - a.puan || a.sira - b.sira; });
    sonuc.oneriler = sonuc.tumu.filter(function (x) { return x.puan >= 2; }).slice(0, 3);
    if (secim.yogunluk === 'Yüksek') sonuc.uyarilar.push('Önce T44 Topraklanma ve T43 Nefes. Derin teknikler gizlendi.');
    if (secim.profil === 'SP') sonuc.uyarilar.push('18 yaş altı: veli bilgilendirmesi ve gizlilik sınırı geçerli; terapi kökenli teknikler gizlendi.');
    if (secim.evre === 'E5') sonuc.uyarilar.push('Kapanış: N03 Eğer–O Zaman Planı + N05 kararlılık 0-10.');
    if (!secim.gundem && !(secim.sinyaller || []).filter(Boolean).length) sonuc.uyarilar.push('En az bir gündem ya da sinyal seçin.');
    return sonuc;
  }

  var api = { oner: oner, puanla: puanla };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else kok.Karar = api;
})(this);
