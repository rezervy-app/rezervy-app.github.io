// Business page behind https://rezervy-app.github.io/?<slug>. Reads only public
// data (database function business_page). Texts are set with textContent, never HTML.
(() => {
  const API = 'https://mtkfyjadyabwkgzhwqfx.supabase.co';
  const KEY = 'sb_publishable_Rzhk_IiECij1teGn_li8BQ_F2-pwzbT';
  const STORE = 'https://apps.apple.com/tr/app/rezervy/id6824963898';
  const CATEGORIES = {
    hair: 'Kuaför & Berber', beauty: 'Güzellik & Bakım', health: 'Sağlık & Diyet', fitness: 'Spor & Fitness',
    education: 'Eğitim & Özel ders', auto: 'Oto bakım', pet: 'Evcil hayvan', other: 'Diğer',
  };
  const content = document.getElementById('content');
  const android = /android/i.test(navigator.userAgent);

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const link = (text, href, cls) => {
    const a = el('a', cls, text);
    a.href = href;
    return a;
  };
  const show = (...nodes) => content.replaceChildren(...nodes);

  /** "?efe-kuafor", also "?efe-kuafor&fbclid=…" and "?efe-kuafor=". */
  const slugOf = (query) => {
    const first = query.replace(/^\?/, '').split('&')[0].replace(/=$/, '').toLowerCase();
    return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(first) && first.length <= 60 ? first : null;
  };
  const price = (n) => {
    n = Number(n);
    if (n === 0) return 'Ücretsiz';
    return '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  };
  const duration = (m) => [m >= 60 ? `${Math.floor(m / 60)} sa` : '', m % 60 ? `${m % 60} dk` : ''].filter(Boolean).join(' ');
  const initials = (name) =>
    name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0].toLocaleUpperCase('tr')).join('');

  const storeButtons = () =>
    android
      ? [el('p', 'hint', 'Rezervy yakında Google Play’de.')]
      : [link('App Store’dan indir', STORE, 'btn light')];

  const home = (title, text) => {
    const card = el('section', 'card');
    card.append(el('h1', '', title), el('p', 'hint', text));
    const buttons = el('div', 'buttons');
    buttons.append(...storeButtons());
    show(card, buttons);
  };

  const business = (b, slug) => {
    document.title = `${b.name} · Rezervy`;
    const card = el('section', 'card');
    const identity = el('div', 'identity');
    const monogram = el('div', 'logo', initials(b.name));
    if (b.logo_path) {
      const img = el('img', 'logo');
      img.alt = `${b.name} logosu`;
      img.onerror = () => img.replaceWith(monogram);
      img.src = `${API}/storage/v1/object/public/business-logos/${b.logo_path.split('/').map(encodeURIComponent).join('/')}`;
      identity.append(img);
    } else {
      identity.append(monogram);
    }
    const names = el('div');
    names.append(el('h1', '', b.name), el('p', 'hint', CATEGORIES[b.category] ?? ''));
    identity.append(names);
    card.append(identity, el('p', 'hint', [b.address, `${b.district}, ${b.city}`].filter(Boolean).join(' · ')));
    if (b.description) card.append(el('p', 'hint', b.description));

    const buttons = el('div', 'buttons');
    if (!android) buttons.append(link('Rezervy’de randevu al', `rezervy://?${slug}`, 'btn'));
    buttons.append(...storeButtons());
    if (/^\+90\d{10}$/.test(b.phone ?? '')) buttons.append(link('İşletmeyi ara', `tel:${b.phone}`, 'btn light'));

    const nodes = [card, buttons];
    if (b.services.length) {
      const list = el('section', 'card list');
      for (const s of b.services) {
        const row = el('div', 'row');
        const name = el('div', '', s.name);
        name.append(el('small', '', duration(s.duration_min)));
        row.append(name, el('span', 'price', price(s.price)));
        list.append(row);
      }
      nodes.push(el('h2', '', 'Hizmetler'), list);
    }
    show(...nodes);
  };

  const slug = slugOf(location.search);
  if (!slug) {
    home('Randevunu saniyeler içinde al', 'Berberden spor salonuna, ilçendeki işletmeyi bul, boş saati seç. Müşteriye de işletmeye de ücretsiz.');
    return;
  }
  fetch(`${API}/rest/v1/rpc/business_page`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_slug: slug }),
  })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((b) =>
      b ? business(b, slug) : home('İşletme bulunamadı', 'Link yanlış olabilir ya da işletme artık Rezervy’de olmayabilir.'),
    )
    .catch(() => home('Sayfa açılamadı', 'İnternet bağlantını kontrol edip sayfayı yenile.'));
})();
