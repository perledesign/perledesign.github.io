/* =========================================================
   Perle Design — Page Wallpaper Engine
   Lit window.WORKSHOP (assets/data/workshop-data.js, mis à jour par le robot GitHub)
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAGE = 24; // nombre de cartes affichées avant « Afficher plus »

  /* ---------- Éléments communs : année, nav, apparitions ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
  const nav = $("#nav");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  // Sur mobile, fait défiler le menu pour montrer le lien de la page en cours
  const active = $(".nav-mid .is-active");
  if (active && active.parentElement.scrollWidth > active.parentElement.clientWidth) active.parentElement.scrollLeft = active.offsetLeft - 16;

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revealObserver.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((el, i) => { el.style.setProperty("--d", Math.min(i, 5) * 0.07 + "s"); revealObserver.observe(el); });

  /* ---------- Données ---------- */
  const data = window.WORKSHOP || { items: [] };
  const all = Array.isArray(data.items) ? data.items.filter((it) => it && it.id && it.title) : [];

  const grid = $("#we-grid");
  const empty = $("#we-empty");
  const more = $("#we-more");
  const q = $("#we-q");
  const typesBox = $("#we-types");
  const updated = $("#we-updated");

  const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n || 0);
  const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Version allégée de l'aperçu pour la grille ; l'original (souvent animé) est chargé au survol
  const small = (url) => (url && /steamuserimages|steamusercontent|akamaihd|steamstatic/.test(url) ? url.split("?")[0] + "?imw=640&imh=360&ima=fit&impolicy=Letterbox&imcolor=%23000000&letterbox=false" : url);
  const safeUrl = (u) => (/^https:\/\/(steamcommunity\.com|[a-z0-9.-]*steam[a-z0-9.-]*\.(com|net))\//i.test(u || "") ? u : "#");

  // Statistiques du haut
  if (all.length) {
    $("#we-stats").hidden = false;
    $("#we-count").textContent = fmt(all.length);
    $("#we-subs").textContent = fmt(all.reduce((t, it) => t + (it.subs || 0), 0));
  }
  if (data.profile) $("#we-profile").href = safeUrl(data.profile);
  if (data.updated) {
    const d = new Date(data.updated);
    if (!isNaN(d)) updated.textContent = "Liste mise à jour automatiquement le " + d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  /* ---------- Filtres par type (créés selon les types présents) ---------- */
  const LABELS = { Scene: "Scène", Video: "Vidéo", Web: "Web", Application: "Application" };
  const types = [...new Set(all.map((it) => it.type).filter(Boolean))];
  let currentType = "all";
  if (types.length > 1) {
    typesBox.innerHTML = [["all", "Tout", all.length], ...types.map((t) => [t, LABELS[t] || t, all.filter((it) => it.type === t).length])]
      .map(([v, l, n]) => `<button class="filter${v === "all" ? " is-active" : ""}" data-type="${esc(v)}" role="tab" aria-selected="${v === "all"}">${esc(l)} <span class="filter-count">${n}</span></button>`)
      .join("");
  } else {
    typesBox.hidden = true;
  }

  /* ---------- Rendu ---------- */
  const ICON_SUBS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
  const ICON_FAV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  const ICON_OUT = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';

  const card = (it) => `
    <article class="we-card is-new" data-preview="${esc(it.preview)}">
      <div class="we-thumb">
        ${it.preview ? `<img src="${esc(small(it.preview))}" alt="" loading="lazy" decoding="async" />` : ""}
        <span class="we-type">${esc(LABELS[it.type] || it.type || "")}</span>
      </div>
      <div class="we-body">
        <h3 class="we-name">${esc(it.title)}</h3>
        <div class="we-meta">
          <span title="Abonnements">${ICON_SUBS}${fmt(it.subs)}</span>
          ${it.favs ? `<span title="Favoris">${ICON_FAV}${fmt(it.favs)}</span>` : ""}
        </div>
        <a class="we-link" href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener">Voir sur le Workshop ${ICON_OUT}</a>
      </div>
    </article>`;

  let list = all;
  let shown = 0;

  const appear = () => {
    const fresh = $$(".we-card.is-new", grid);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fresh.forEach((c, i) => setTimeout(() => c.classList.remove("is-new"), reduceMotion ? 0 : Math.min(i, 12) * 40));
    }));
  };

  const showMore = () => {
    const next = list.slice(shown, shown + PAGE);
    grid.insertAdjacentHTML("beforeend", next.map(card).join(""));
    shown += next.length;
    more.hidden = shown >= list.length;
    more.textContent = `Afficher plus (${list.length - shown})`;
    appear();
  };

  const apply = () => {
    const term = norm(q.value.trim());
    list = all.filter((it) =>
      (currentType === "all" || it.type === currentType) &&
      (!term || norm(it.title).includes(term) || (it.tags || []).some((t) => norm(t).includes(term))));
    grid.innerHTML = "";
    shown = 0;
    if (!all.length) {
      empty.hidden = false;
      empty.textContent = "La liste des fonds d'écran arrive bientôt : elle se remplit automatiquement depuis le Steam Workshop.";
      more.hidden = true;
      return;
    }
    empty.hidden = list.length > 0;
    empty.textContent = "Aucun fond d'écran ne correspond à cette recherche.";
    showMore();
  };

  // Squelettes pendant le tout premier affichage
  grid.innerHTML = '<div class="we-skel"></div>'.repeat(6);

  more.addEventListener("click", showMore);
  let t = 0;
  q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(apply, 150); });
  typesBox.addEventListener("click", (e) => {
    const b = e.target.closest(".filter");
    if (!b) return;
    currentType = b.dataset.type;
    $$(".filter", typesBox).forEach((x) => { const on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-selected", on); });
    apply();
  });

  // Aperçu animé au survol (chargé seulement la première fois qu'on passe dessus)
  grid.addEventListener("pointerover", (e) => {
    const c = e.target.closest(".we-card");
    if (!c || c.dataset.anim || !c.dataset.preview || reduceMotion) return;
    c.dataset.anim = "1";
    const thumb = $(".we-thumb", c);
    const base = $("img", thumb);
    if (!base || base.getAttribute("src") === c.dataset.preview) return;
    const im = new Image();
    im.className = "we-anim";
    im.alt = "";
    im.decoding = "async";
    im.onload = () => im.classList.add("is-ready");
    im.src = c.dataset.preview;
    thumb.insertBefore(im, base.nextSibling);
  });

  apply();
})();
