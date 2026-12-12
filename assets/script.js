/* =========================================================
   Perle Design — Portfolio · script
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Année du footer ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Nav : fond au scroll + lien actif ---------- */
  const nav = $("#nav");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const navLinks = $$(".nav-mid a");
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("section[id]").forEach((s) => sectionObserver.observe(s));

  /* ---------- Apparition au scroll (avec léger décalage en cascade) ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revealObserver.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  $$(".reveal").forEach((el) => {
    const parent = el.parentElement;
    const siblings = parent ? $$(":scope > .reveal", parent) : [];
    const i = siblings.indexOf(el);
    if (i > 0) el.style.setProperty("--d", Math.min(i, 6) * 0.08 + "s");
    revealObserver.observe(el);
  });

  /* ---------- Filtres des réalisations ---------- */
  const items = $$(".work-item");
  const filters = $$(".filter");

  filters.forEach((btn) => {
    const f = btn.dataset.filter;
    const n = f === "all" ? items.length : items.filter((it) => it.dataset.cat === f).length;
    const count = $(".filter-count", btn);
    if (count) count.textContent = n;
  });

  const applyFilter = (f) => {
    filters.forEach((b) => {
      const on = b.dataset.filter === f;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on);
    });
    items.forEach((it) => it.classList.add("is-leaving"));
    setTimeout(() => {
      items.forEach((it) => {
        const show = f === "all" || it.dataset.cat === f;
        it.classList.toggle("is-hidden", !show);
        it.classList.add("is-in");
      });
      requestAnimationFrame(() => requestAnimationFrame(() => items.forEach((it) => it.classList.remove("is-leaving"))));
    }, reduceMotion ? 0 : 260);
  };
  filters.forEach((b) => b.addEventListener("click", () => applyFilter(b.dataset.filter)));

  /* ---------- Préchargement des images (rend la fiche instantanée) ---------- */
  const fullLoaded = new Set();
  const inflight = new Map();
  const preload = (url) => {
    if (!url) return Promise.resolve();
    if (fullLoaded.has(url)) return Promise.resolve();
    if (inflight.has(url)) return inflight.get(url);
    const pr = new Promise((res) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => { fullLoaded.add(url); inflight.delete(url); res(); };
      im.onerror = () => { inflight.delete(url); res(); };
      im.src = url;
    });
    inflight.set(url, pr);
    return pr;
  };
  const fullOf = (it) => $("img", it)?.dataset.full;

  // Charge les grandes images une par une (2 à la fois), dans l'ordre donné
  let queueRun = 0;
  const preloadQueue = (urls) => {
    const run = ++queueRun;
    const list = urls.filter((u) => u && !fullLoaded.has(u));
    let i = 0;
    const worker = async () => {
      while (i < list.length && run === queueRun) await preload(list[i++]);
    };
    worker(); worker();
  };

  // Survol d'une création : sa grande image commence à charger
  items.forEach((it) => {
    const warm = () => preload(fullOf(it));
    it.addEventListener("pointerenter", warm, { passive: true });
    it.addEventListener("focus", warm);
    it.addEventListener("touchstart", warm, { passive: true });
  });

  // Une fois la page chargée : toutes les miniatures en arrière-plan
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
  window.addEventListener("load", () => idle(() => {
    items.forEach((it) => { const im = $("img", it); if (im) im.loading = "eager"; });
  }));

  /* ---------- Lightbox (agrandissement + précédente/suivante) ---------- */
  const lb = $("#lightbox");
  const lbImg = $("#lb-img");
  const lbTitle = $("#lb-title");
  const lbSub = $("#lb-sub");
  const lbDesc = $("#lb-desc");
  const lbCount = $("#lb-count");
  let current = 0;
  let lastFocus = null;
  let loadToken = 0;

  const visible = () => items.filter((it) => !it.classList.contains("is-hidden"));

  const show = (index) => {
    const list = visible();
    if (!list.length) return;
    current = (index + list.length) % list.length;
    const it = list[current];
    const img = $("img", it);
    const name = $(".w-meta", it)?.textContent || "";
    const cat = $(".w-cat", it)?.textContent || "";
    // 1) la miniature (déjà en cache) s'affiche tout de suite
    // 2) la grande image la remplace dès qu'elle est chargée
    const thumb = img.currentSrc || img.src;
    const full = img.dataset.full || thumb;
    const token = ++loadToken;
    lbImg.classList.remove("is-loading");
    if (fullLoaded.has(full)) {
      lbImg.src = full;
    } else {
      lbImg.src = thumb;
      if (full !== thumb) {
        lbImg.classList.add("is-loading");
        preload(full).then(() => {
          if (token !== loadToken) return;
          if (fullLoaded.has(full)) lbImg.src = full;
          lbImg.classList.remove("is-loading");
        });
      }
    }
    lbImg.alt = img.alt;
    // précharge les voisines en priorité, puis toutes les autres
    const order = [];
    for (let d = 1; d < list.length; d++) {
      order.push(list[(current + d) % list.length], list[(current - d + list.length * 2) % list.length]);
    }
    preloadQueue([...new Set(order)].map(fullOf));
    lbTitle.textContent = name;
    lbSub.textContent = it.dataset.sub || cat;
    lbDesc.textContent = it.dataset.desc || "";
    lbDesc.hidden = !it.dataset.desc;
    lbCount.textContent = `${cat} · ${String(current + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
  };

  const open = (it) => {
    lastFocus = document.activeElement;
    show(visible().indexOf(it));
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    $("#lb-close").focus();
  };

  const close = () => {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  };

  items.forEach((it) => {
    it.setAttribute("tabindex", "0");
    it.setAttribute("role", "button");
    it.addEventListener("click", () => open(it));
    it.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(it); }
    });
  });

  $("#lb-close").addEventListener("click", close);
  $("#lb-prev").addEventListener("click", (e) => { e.stopPropagation(); show(current - 1); });
  $("#lb-next").addEventListener("click", (e) => { e.stopPropagation(); show(current + 1); });
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });

  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });

  // Glisser du doigt sur mobile
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ---------- Services : inclinaison 3D à la souris ---------- */
  if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
    $$(".srv").forEach((card) => {
      let raf = 0, px = 0, py = 0, rect = null;
      const render = () => {
        raf = 0;
        if (!rect) return;
        const x = (px - rect.left) / rect.width;
        const y = (py - rect.top) / rect.height;
        card.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      };
      card.addEventListener("pointerenter", () => { rect = card.getBoundingClientRect(); card.classList.add("is-tilting"); });
      card.addEventListener("pointermove", (e) => {
        if (!rect) rect = card.getBoundingClientRect();
        px = e.clientX; py = e.clientY;
        if (!raf) raf = requestAnimationFrame(render);
      });
      card.addEventListener("pointerleave", () => {
        rect = null;
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Pile de cartes de l'accueil ----------
     Remplie automatiquement avec les créations de la grille « Réalisations ». */
  const psStack = $("#ps-stack");
  if (psStack && items.length) {
    const DATA = items.map((it, i) => {
      const img = $("img", it);
      return {
        id: i + 1,
        el: it,
        title: $(".w-meta", it)?.textContent.trim() || "",
        tag: $(".w-cat", it)?.textContent.trim() || "",
        cat: it.dataset.cat || "",
        src: (() => {
          const set = (img.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)).filter((x) => x[0]);
          set.sort((x, y) => parseInt(y[1]) - parseInt(x[1]));
          return set[0]?.[0] || img.getAttribute("src");
        })(),
        alt: img.alt,
      };
    });
    const ROT = [-7, 9, -4, 6, -10, 5, -2, 8, -6, 10, -5, 3];
    const MAX = Math.min(8, DATA.length);
    const TOUCH = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    const T = TOUCH ? { out: 380, hold: 120, move: 320, prev: 400, shuffle: 900, amp: 140 }
                    : { out: 500, hold: 320, move: 560, prev: 600, shuffle: 1100, amp: 260 };
    const ms = (v) => (reduceMotion ? 0 : v);
    const pad = (n) => String(n).padStart(2, "0");

    let cards = [...DATA];
    let els = [];
    let busy = false;
    let playTimer = null;
    let inView = true;

    const counter = $("#ps-counter");
    const playBtn = $("#ps-play");

    const build = () => {
      const c = document.createElement("div");
      c.className = "ps-card";
      c.innerHTML = '<div class="ps-img"><img alt="" decoding="async" draggable="false"><span class="ps-tag"></span></div>' +
                    '<div class="ps-cap"><h3 class="ps-title"></h3><span class="ps-num"></span></div>';
      c._r = { img: $("img", c), tag: $(".ps-tag", c), title: $(".ps-title", c), num: $(".ps-num", c) };
      return c;
    };
    const fill = (c, d) => {
      if (c._r.img.getAttribute("src") !== d.src) c._r.img.src = d.src;
      c._r.img.alt = d.alt;
      c._r.tag.textContent = d.tag;
      c._r.title.textContent = d.title;
      c._r.num.textContent = "N° " + pad(d.id);
      c.dataset.cat = d.cat;
      c.setAttribute("aria-label", `${d.title}, ${d.tag}, ${d.id} sur ${DATA.length}`);
    };
    const place = (c, i) => {
      const s = 1 - i * 0.022;
      c.style.transform = `translate3d(0, ${i * -3}px, ${-i * 12}px) rotate(${ROT[i % ROT.length]}deg) scale(${s})`;
      c.style.zIndex = String(MAX - i);
      c.classList.toggle("is-top", i === 0);
      c.setAttribute("tabindex", i === 0 ? "0" : "-1");
      c.setAttribute("role", "button");
    };
    const updateCounter = () => { if (counter && cards[0]) counter.textContent = `${pad(cards[0].id)} / ${pad(DATA.length)}`; };

    const render = () => {
      els.forEach((c, i) => {
        c.style.transition = "";
        fill(c, cards[i]);
        place(c, i);
        c.style.opacity = "1";
      });
      updateCounter();
    };

    for (let i = 0; i < MAX; i++) { const c = build(); psStack.appendChild(c); els.push(c); }
    render();

    const lock = () => (busy ? false : (busy = true));
    const unlock = (t) => setTimeout(() => { busy = false; }, t);

    const next = (dx = 180, dy = -40) => {
      if (!lock()) return;
      const top = els[0];
      top.style.transition = `transform ${ms(T.out)}ms ease-in, opacity ${ms(T.out * 0.8)}ms ease`;
      top.style.transform = `translate3d(${dx * 2}px, ${dy * 2}px, 50px) rotate(${dx * 0.1}deg)`;
      top.style.opacity = "0";
      setTimeout(() => {
        cards.push(cards.shift());
        els.push(els.shift());
        const before = els.map((c) => c.style.transform);
        els.forEach((c, i) => { fill(c, cards[i]); place(c, i); });
        const after = els.map((c) => c.style.transform);
        els.forEach((c, i) => {
          c.style.transition = "none";
          c.style.transform = i === els.length - 1 ? after[i] : before[i];
          c.style.opacity = i === els.length - 1 ? "0" : "1";
        });
        void psStack.offsetHeight;
        els.forEach((c, i) => {
          c.style.transition = `transform ${ms(T.move)}ms var(--ease), opacity 0.4s ease`;
          c.style.transform = after[i];
          c.style.opacity = "1";
        });
        updateCounter();
        unlock(ms(T.move));
      }, ms(T.hold));
    };

    const prev = () => {
      if (!lock()) return;
      cards.unshift(cards.pop());
      els.unshift(els.pop());
      const moved = els[0];
      moved.style.transition = "none";
      moved.style.transform = "translate3d(0, -200px, 100px) rotate(0deg)";
      moved.style.opacity = "0";
      els.forEach((c, i) => {
        fill(c, cards[i]);
        if (i) { c.style.transition = `transform ${ms(T.prev)}ms var(--ease)`; place(c, i); c.style.opacity = "1"; }
      });
      void psStack.offsetHeight;
      moved.style.transition = `transform ${ms(T.prev)}ms var(--ease), opacity 0.45s ease`;
      place(moved, 0);
      moved.style.opacity = "1";
      updateCounter();
      unlock(ms(T.prev));
    };

    const shuffle = () => {
      if (!lock()) return;
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      const d = ms(T.shuffle);
      els.forEach((c, i) => {
        const x = (Math.random() - 0.5) * T.amp, y = (Math.random() - 0.5) * T.amp, r = (Math.random() - 0.5) * 36;
        c.style.transition = d ? `transform ${d}ms var(--ease)` : "none";
        c.style.transitionDelay = d ? `${i * 28}ms` : "0ms";
        c.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${r}deg)`;
      });
      setTimeout(() => {
        els.forEach((c) => { c.style.transitionDelay = ""; c.style.transition = `transform ${ms(450)}ms var(--ease)`; });
        els.forEach((c, i) => { fill(c, cards[i]); place(c, i); });
        updateCounter();
        unlock(ms(460));
      }, d + 150);
    };

    const setPlay = (on) => {
      clearInterval(playTimer);
      playTimer = on ? setInterval(() => { if (!busy && inView && !lb.classList.contains("is-open")) next(200, -30); }, 2500) : null;
      playBtn.setAttribute("aria-pressed", String(on));
      playBtn.setAttribute("aria-label", on ? "Arrêter la lecture automatique" : "Lancer la lecture automatique");
    };

    const zoom = () => {
      const it = cards[0].el;
      if (it.classList.contains("is-hidden")) {
        items.forEach((x) => x.classList.remove("is-hidden", "is-leaving"));
        filters.forEach((b) => { const on = b.dataset.filter === "all"; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); });
      }
      setPlay(false);
      open(it);
    };

    $("#ps-next").addEventListener("click", () => next());
    $("#ps-prev").addEventListener("click", prev);
    $("#ps-shuffle").addEventListener("click", shuffle);
    $("#ps-zoom").addEventListener("click", zoom);
    playBtn.addEventListener("click", () => setPlay(!playTimer));

    // Glisser la carte du dessus (souris + tactile)
    let drag = null;
    psStack.addEventListener("pointerdown", (e) => {
      const c = e.target.closest(".ps-card");
      if (!c || c !== els[0] || busy || (e.pointerType === "mouse" && e.button !== 0)) return;
      drag = { c, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: Date.now(), id: e.pointerId };
      c.setPointerCapture(e.pointerId);
      c.style.transition = "none";
    });
    psStack.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.x;
      drag.dy = e.clientY - drag.y;
      drag.c.style.transform = `translate3d(${drag.dx}px, ${drag.dy}px, 0) rotate(${ROT[0] + drag.dx * 0.05}deg)`;
    });
    const endDrag = (e, cancelled) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { c, dx, dy, t } = drag;
      drag = null;
      const dist = Math.hypot(dx, dy);
      if (!cancelled && dist > 100) next(dx, dy);
      else if (!cancelled && dist < 8 && Date.now() - t < 350) next(150, -50);
      else { c.style.transition = "transform 0.3s var(--ease)"; place(c, 0); }
    };
    psStack.addEventListener("pointerup", (e) => endDrag(e, false));
    psStack.addEventListener("pointercancel", (e) => endDrag(e, true));
    psStack.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target === els[0]) { e.preventDefault(); next(150, -50); }
    });

    // Flèches du clavier : seulement quand la pile est visible et la fiche fermée
    const psObserver = new IntersectionObserver(([en]) => { inView = en.isIntersecting; }, { threshold: 0.3 });
    psObserver.observe(psStack);
    document.addEventListener("keydown", (e) => {
      if (lb.classList.contains("is-open") || !inView || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden && playTimer) setPlay(false); });
  }

  /* ---------- Bouton « Copier » du contact ---------- */
  const copyBtn = $("#copy-btn");
  const contactValue = $("#contact-value");
  if (copyBtn && contactValue) {
    copyBtn.addEventListener("click", async () => {
      const text = contactValue.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch {}
        ta.remove();
      }
      copyBtn.classList.add("is-copied");
      clearTimeout(copyBtn._t);
      copyBtn._t = setTimeout(() => copyBtn.classList.remove("is-copied"), 1800);
    });
  }
})();
