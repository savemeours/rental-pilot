(function () {
  function score(order) {
    if (!/LCGC \/ Entry-level|MPV keluarga/.test(order)) return -1;
    if (/Bayar 2x lipat|bayar belakangan|Tujuan belum pasti/i.test(order)) return -1;
    if (/Pelanggan langganan/.test(order)) return 4;
    if (/Pakai sopir/.test(order)) return 3;
    if (!/KTP, KK, PBB lengkap/.test(order) || !/Transfer DP dulu|Bayar tunai penuh di muka/.test(order)) return -1;
    if (/baru aktif|Luar kota jauh/i.test(order) && !/Jaminan motor.*STNK/.test(order)) return -1;
    return 2;
  }

  function unitScore(unit, minimum) {
    const condition = unit.match(/Kondisi\s*(\d+)%/i);
    if (!condition || Number(condition[1]) < minimum || !/Kosong/.test(unit)) return -1;
    if (/Bentrok|Servis|Dicari|Nonaktif/i.test(unit)) return -1;
    return Number(condition[1]) + (/Naik kelas/.test(unit) ? 0 : 120);
  }

  globalThis.RentalPilot = { score, unitScore };
})();
