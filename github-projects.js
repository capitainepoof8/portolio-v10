"use strict";

/* ==========================================================================
   Page Projets : derniers dépôts GitHub publics
   Les données viennent d'une source externe : les cartes sont construites avec
   createElement et textContent, sans jamais injecter de HTML brut.
   ========================================================================== */
(() => {
  const grid = document.querySelector("[data-github-repos]");
  if (!grid) return;

  const status = document.querySelector("[data-github-status]");
  const user = grid.dataset.githubUser || "capitainepoof8";
  const limit = Number.parseInt(grid.dataset.githubLimit, 10) || 6;

  // Dépôts à ne pas afficher (comparaison sans tenir compte de la casse).
  // « capitainepoof8 » est le dépôt du profil GitHub et « test » un dépôt d'essai ;
  // on peut compléter cette liste à tout moment.
  const EXCLUDED_REPOS = ["capitainepoof8", "test"];

  const API_URL = `https://api.github.com/users/${encodeURIComponent(user)}/repos?type=owner&sort=pushed&per_page=100`;
  // La limite fait partie de la clé : l'accueil (3) et la page Projets (6) ont chacun leur cache.
  const CACHE_KEY = `github-repos:${user}:${limit}`;
  const CACHE_DURATION = 60 * 60 * 1000; // 1 heure

  // Couleurs des pastilles de langage ; sans entrée, aucune couleur n'est posée.
  const LANGUAGE_COLORS = {
    HTML: "#e34c26",
    CSS: "#563d7c",
    JavaScript: "#f1e05a",
    TypeScript: "#3178c6",
    Python: "#3572A5",
    Swift: "#F05138",
    Java: "#b07219",
    PHP: "#4F5D95",
    Dart: "#00B4AB",
    "Jupyter Notebook": "#DA5B0B"
  };

  const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

  /* --- Cache localStorage (accès protégés : il peut être indisponible) --- */
  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.repos) || typeof data.savedAt !== "number") return null;
      return data;
    } catch {
      return null;
    }
  }

  function writeCache(repos) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), repos }));
    } catch {
      /* Stockage plein ou désactivé : on continue sans cache. */
    }
  }

  /* --- Données --- */
  // Ne garde que les champs utiles avant de les mettre en cache.
  function pickFields(repo) {
    return {
      name: repo.name,
      description: repo.description,
      html_url: repo.html_url,
      homepage: repo.homepage,
      language: repo.language,
      stargazers_count: repo.stargazers_count,
      pushed_at: repo.pushed_at
    };
  }

  function selectRepos(list) {
    const excluded = EXCLUDED_REPOS.map((name) => name.toLowerCase());
    return list
      .filter((repo) => repo && !repo.fork && !repo.archived && !excluded.includes(String(repo.name).toLowerCase()))
      .slice(0, limit)
      .map(pickFields);
  }

  async function fetchRepos() {
    const response = await fetch(API_URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`GitHub a répondu ${response.status}`);
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error("Réponse inattendue");
    return selectRepos(list);
  }

  /* --- Affichage --- */
  function isExternalSite(url) {
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return false;
    return !/^https?:\/\/(www\.)?github\.com\/capitainepoof8\/?$/i.test(url.trim());
  }

  function createLink(href, label) {
    const link = document.createElement("a");
    link.className = "card-link";
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    link.append(`${label} `);
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(arrow);
    return link;
  }

  function createCard(repo) {
    const card = document.createElement("article");
    card.className = "repo-card";

    const top = document.createElement("div");
    top.className = "repo-card-top";

    if (repo.language) {
      const language = document.createElement("span");
      language.className = "repo-language";
      const dot = document.createElement("span");
      dot.className = "repo-language-dot";
      dot.setAttribute("aria-hidden", "true");
      const color = LANGUAGE_COLORS[repo.language];
      if (color) dot.style.setProperty("--lang-color", color);
      language.append(dot, repo.language);
      top.append(language);
    }

    const date = document.createElement("span");
    date.className = "repo-date";
    const pushed = new Date(repo.pushed_at);
    date.textContent = Number.isNaN(pushed.getTime()) ? "" : `Mis à jour le ${dateFormat.format(pushed)}`;
    top.append(date);

    if (repo.stargazers_count > 0) {
      const stars = document.createElement("span");
      stars.className = "repo-stars";
      stars.setAttribute("aria-label", `${repo.stargazers_count} étoiles`);
      stars.textContent = `★ ${repo.stargazers_count}`;
      top.append(stars);
    }

    const title = document.createElement("h3");
    title.className = "repo-name";
    // Nom officiel du dépôt, tel qu'il apparaît sur GitHub.
    title.textContent = repo.name;

    const description = document.createElement("p");
    description.className = "repo-description";
    description.textContent = repo.description || "Pas encore de description.";

    const links = document.createElement("div");
    links.className = "repo-links";
    links.append(createLink(repo.html_url, "Voir le code"));
    if (isExternalSite(repo.homepage)) links.append(createLink(repo.homepage, "Voir le site"));

    card.append(top, title, description, links);
    return card;
  }

  function showStatus(message) {
    if (!status) return;
    status.textContent = message;
    status.hidden = false;
  }

  function render(repos) {
    if (repos.length === 0) {
      grid.replaceChildren();
      showStatus("Aucun dépôt public à afficher pour le moment.");
    } else {
      grid.replaceChildren(...repos.map(createCard));
    }
    grid.setAttribute("aria-busy", "false");
  }

  function renderError() {
    grid.replaceChildren();
    showStatus("Impossible de charger les dépôts GitHub pour le moment.");
    grid.setAttribute("aria-busy", "false");
  }

  /* --- Démarrage : cache frais, sinon API, sinon cache périmé --- */
  async function init() {
    const cached = readCache();
    if (cached && Date.now() - cached.savedAt < CACHE_DURATION) {
      render(cached.repos);
      return;
    }
    try {
      const repos = await fetchRepos();
      writeCache(repos);
      render(repos);
    } catch {
      if (cached) render(cached.repos);
      else renderError();
    }
  }

  init();
})();
