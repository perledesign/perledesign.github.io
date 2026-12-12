/* =========================================================
   Perle Design — Page Carrière
   Calcule l'année géante et la couleur de chaque étape à partir du HTML :
   il suffit d'ajouter / modifier des <li class="event"> dans carriere.html.
   ========================================================= */
(() => {
  // Année du footer
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Fond de la barre de navigation au scroll
  const nav = document.getElementById("nav");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Teintes violettes de la marque, utilisées à tour de rôle
  const HUES = [277, 305, 252, 290];

  const events = [...document.querySelectorAll(".timeline .event")];
  if (!events.length) return;

  const steps = events.map((ev, i) => {
    const t = ev.querySelector("time");
    const raw = (t && (t.getAttribute("datetime") || t.textContent)) || "";
    const y = parseInt(raw.match(/\d{4}/)?.[0] || new Date().getFullYear(), 10);
    const hue = HUES[i % HUES.length];
    ev.style.setProperty("--c", hue);
    return { y, hue };
  });

  // Chaque étape « tient » sur une plage du scroll, l'année défile entre deux étapes
  const n = steps.length;
  let frames = "";
  steps.forEach((s, i) => {
    const start = i === 0 ? 0 : ((i + 0.2) / n) * 100;
    const end = i === n - 1 ? 100 : ((i + 0.8) / n) * 100;
    frames += `${start.toFixed(1)}%, ${end.toFixed(1)}% { --year: ${s.y}; --hue: ${s.hue}; }\n`;
  });

  const css = document.createElement("style");
  css.textContent = `@keyframes travel {\n${frames}}`;
  document.head.appendChild(css);

  // Valeurs de départ si le navigateur ne gère pas les animations au scroll
  const main = document.querySelector(".career");
  if (main) {
    main.style.setProperty("--year", steps[n - 1].y);
    main.style.setProperty("--hue", steps[0].hue);
  }
})();
