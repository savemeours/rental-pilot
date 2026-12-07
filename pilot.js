(() => {
  const game = document.querySelector('#app');
  if (!game || !document.getElementById('timeButtons')) return;

  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Rental Pilot');
  panel.style.cssText = 'position:fixed;right:8px;top:62px;z-index:99999;max-width:220px;padding:10px;background:#17273b;color:white;border:1px solid #75b8be;border-radius:10px;font:13px system-ui';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.style.cssText = 'background:#b8f2dc;color:#142737;border:0;border-radius:6px;padding:6px;cursor:pointer';
  toggle.textContent = 'Mulai Rental Pilot';
  toggle.setAttribute('aria-pressed', 'false');
  const message = document.createElement('div');
  message.setAttribute('role', 'status');
  message.style.marginTop = '6px';
  message.textContent = 'Buka garasi untuk mulai.';
  panel.append(toggle, message);
  document.body.append(panel);

  let active = false;
  let pending = null;
  let timer = null;
  let attempted = new Set();
  let seenDay = '';
  let booked = 0;

  const clean = (s) => s.replace(/\s+/g, ' ').trim();
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
  const buttons = (root, fn) => Array.from(root.querySelectorAll('button')).filter(
    el => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && visible(el) && fn(clean(el.innerText), el)
  );
  const exact = (name, root = document) => buttons(root, label => label === name);
  const time = (name) => buttons(game, (_, el) => el.getAttribute('aria-label') === name)[0];
  const choiceHeading = () => Array.from(document.querySelectorAll('h2,h3')).find(
    el => visible(el) && clean(el.innerText) === 'Pilih unit'
  );
  function stop(reason) {
    active = false;
    pending = null;
    clearInterval(timer);
    time('Jeda simulasi')?.click();
    toggle.textContent = 'Mulai Rental Pilot';
    toggle.setAttribute('aria-pressed', 'false');
    message.textContent = reason;
  }

  function step() {
    if (!active) return;
    const heading = choiceHeading();
    const gameText = game.innerText;
    if (/peringatan belum ditangani|Laporan unit kembali/i.test(gameText) ||
        exact('Periksa GPS, tetap jeda').length || Array.from(document.querySelectorAll('[role="alertdialog"]')).some(visible)) {
      stop('Dijeda. Tangani laporan atau peringatan game, lalu lanjutkan.');
      return;
    }

    if (pending) {
      if (!heading) {
        if (Date.now() - pending > 3500) stop('Pilihan unit tidak muncul. Periksa pesanan secara manual.');
        return;
      }
      const options = buttons(document, label => /Kosong.*Kondisi/i.test(label))
        .map(button => ({ button, score: RentalPilot.unitScore(clean(button.innerText), 65) }))
        .filter(item => item.score >= 0).sort((a, b) => b.score - a.score);
      pending = null;
      if (options.length) {
        options[0].button.click();
        booked++;
        message.textContent = 'Pemilihan unit dikirim: ' + booked;
      } else {
        const close = exact('Tutup');
        if (close.length !== 1) return stop('Tidak ada unit yang sesuai. Tutup pilihan unit secara manual.');
        close[0].click();
        message.textContent = 'Tidak ada unit sehat yang tersedia.';
      }
      return;
    }
    if (heading) return stop('Pemilihan unit manual sedang terbuka.');
    if (!/Pesanan masuk/.test(gameText)) return stop('Buka tab Pesanan untuk melanjutkan.');
    const day = gameText.match(/Hari\s+\d+\s*,/)?.[0];
    if (!day) return stop('Buka garasi terlebih dahulu.');
    if (day !== seenDay) {
      attempted = new Set();
      seenDay = day;
    }

    const orders = Array.from(game.querySelectorAll('.order')).filter(visible)
      .map(card => ({ card, score: RentalPilot.score(clean(card.innerText)), key: clean(card.innerText) }))
      .filter(item => item.score >= 0 && !attempted.has(item.key))
      .sort((a, b) => b.score - a.score);
    const order = orders.find(item => exact('Terima', item.card).length === 1);
    if (order) {
      time('Jeda simulasi')?.click();
      attempted.add(order.key);
      pending = Date.now();
      exact('Terima', order.card)[0]?.click();
      return;
    }
    const resume = time('Jalankan simulasi 2×');
    if (resume && resume.getAttribute('aria-pressed') !== 'true') resume.click();
  }

  toggle.addEventListener('click', () => {
    if (active) return stop('Dijeda oleh pengguna.');
    active = true;
    toggle.textContent = 'Jeda Rental Pilot';
    toggle.setAttribute('aria-pressed', 'true');
    message.textContent = 'Aktif. Buka tab Pesanan.';
    timer = setInterval(step, 1000);
    step();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active) stop('Dijeda karena tab game tidak terlihat.');
  });
})();
