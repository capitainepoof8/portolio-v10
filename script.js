/* ==========================================================================
   script.js : comportements communs du portfolio (sans dépendance).
   Menu plein écran, en-tête masqué au défilement, transitions de page,
   apparitions au défilement, année courante, filtres des projets et
   validation du formulaire de contact.
   ========================================================================== */
'use strict';

const body = document.body;
// Page courante déclarée par l'attribut data-page du body.
const currentPage = body.dataset.page;
// Respect de la préférence système qui demande de réduire les animations.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   1. Année courante
   ========================================================================== */
document.querySelectorAll('.current-year').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

/* ==========================================================================
   2. Menu plein écran
   ========================================================================== */
const menu = document.querySelector('[data-menu]');
const menuToggle = document.querySelector('[data-menu-toggle]');
const menuClose = document.querySelector('[data-menu-close]');
const header = document.querySelector('[data-header]');
// Durée de l'animation de fermeture avant de reposer l'attribut hidden.
const MENU_CLOSE_DELAY = reduceMotion ? 0 : 400;
let menuCloseTimer = null;

const isMenuOpen = () => Boolean(menu && !menu.hidden && menu.classList.contains('is-open'));

// Ouvre le menu : retire hidden, puis ajoute la classe d'animation au rendu suivant.
const openMenu = () => {
  if (!menu) return;
  window.clearTimeout(menuCloseTimer);
  menu.hidden = false;
  // Lecture forcée de la mise en page pour que la transition parte bien de l'état fermé.
  void menu.offsetHeight;
  menu.classList.add('is-open');
  body.classList.add('menu-open');
  header?.classList.remove('is-hidden');
  menuToggle?.setAttribute('aria-expanded', 'true');
  menu.querySelector('.site-menu-link')?.focus();
};

// Ferme le menu, repose hidden après l'animation et rend le focus au bouton.
const closeMenu = ({ restoreFocus = true } = {}) => {
  if (!menu || menu.hidden) return;
  menu.classList.remove('is-open');
  body.classList.remove('menu-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuCloseTimer = window.setTimeout(() => { menu.hidden = true; }, MENU_CLOSE_DELAY);
  if (restoreFocus) menuToggle?.focus();
};

menuToggle?.addEventListener('click', () => {
  if (isMenuOpen()) closeMenu();
  else openMenu();
});
menuClose?.addEventListener('click', () => closeMenu());

// La touche Échap ferme le menu.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isMenuOpen()) closeMenu();
});

// Marque le lien de la page courante.
document.querySelectorAll('[data-page-link]').forEach((link) => {
  if (link.dataset.pageLink === currentPage) link.setAttribute('aria-current', 'page');
});

/* ==========================================================================
   3. En-tête masqué quand on défile vers le bas
   ========================================================================== */
let lastScrollY = window.scrollY;
let scrollTicking = false;

const updateHeader = () => {
  const y = window.scrollY;
  if (!isMenuOpen()) {
    if (y > 120 && y > lastScrollY) header?.classList.add('is-hidden');
    else if (y < lastScrollY || y <= 120) header?.classList.remove('is-hidden');
  }
  lastScrollY = y;
  scrollTicking = false;
};

// Logo lisible : l'en-tête reçoit .is-on-dark quand son centre vertical est sur une zone sombre.
const darkZones = document.querySelectorAll('.home-hero, .section-dark, .footer-cta');
const updateHeaderTheme = () => {
  if (!header || darkZones.length === 0) return;
  const probe = header.getBoundingClientRect().height / 2;
  const onDark = [...darkZones].some((zone) => {
    const rect = zone.getBoundingClientRect();
    return rect.top <= probe && rect.bottom >= probe;
  });
  header.classList.toggle('is-on-dark', onDark);
};

const onScrollOrResize = () => {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(() => {
    updateHeader();
    updateHeaderTheme();
  });
};

window.addEventListener('scroll', onScrollOrResize, { passive: true });
window.addEventListener('resize', onScrollOrResize, { passive: true });
updateHeaderTheme();

/* ==========================================================================
   4. Transitions de page
   ========================================================================== */
// Durée pendant laquelle le rideau monte avant le changement de page.
const LEAVE_DELAY = 600;

// Le rideau d'arrivée est une animation CSS autonome (voir base.css) : aucun code ici.
// Retour arrière depuis le cache du navigateur : le rideau de sortie doit disparaître.
window.addEventListener('pageshow', (event) => {
  if (event.persisted || body.classList.contains('is-leaving')) body.classList.remove('is-leaving');
});

// Vérifie qu'un lien mène vers une page HTML interne du portfolio.
const isInternalPage = (link) => {
  if (!link.href || link.target || link.hasAttribute('download')) return false;
  const url = new URL(link.href, window.location.href);
  return url.origin === window.location.origin && url.pathname.endsWith('.html');
};

document.querySelectorAll('a.page-link').forEach((link) => {
  link.addEventListener('click', (event) => {
    // Laisse le navigateur gérer les clics avec modificateur et les liens externes.
    if (reduceMotion || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!isInternalPage(link)) return;
    event.preventDefault();
    const href = link.href;
    body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = href; }, LEAVE_DELAY);
  });
});

/* ==========================================================================
   5. Apparitions au défilement
   ========================================================================== */
// Découpe les textes d'un nœud en mots, en conservant <br>, <em> et autres éléments imbriqués.
const splitNode = (node, counter) => {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      if (!child.nodeValue.trim()) return;
      const fragment = document.createDocumentFragment();
      child.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          fragment.append(document.createTextNode(part));
          return;
        }
        const word = document.createElement('span');
        word.className = 'split-word';
        word.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.className = 'split-word-inner';
        inner.style.setProperty('--i', String(counter.value));
        inner.textContent = part;
        word.append(inner);
        fragment.append(word);
        counter.value += 1;
      });
      child.replaceWith(fragment);
    } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
      splitNode(child, counter);
    }
  });
};

// Prépare un élément [data-split] une seule fois, avec un texte lisible pour les lecteurs d'écran.
const splitText = (element) => {
  if (element.dataset.splitReady) return;
  element.dataset.splitReady = 'true';
  if (!element.hasAttribute('aria-label')) {
    element.setAttribute('aria-label', element.textContent.replace(/\s+/g, ' ').trim());
  }
  splitNode(element, { value: 0 });
};

const revealObserver = (!reduceMotion && 'IntersectionObserver' in window)
  ? new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 })
  : null;

// Observe un élément .reveal ou [data-split] ; exposée pour le contenu ajouté plus tard.
const observeReveal = (element) => {
  if (!element) return;
  if (!revealObserver) {
    element.classList.add('is-visible');
    return;
  }
  if (element.hasAttribute('data-split')) splitText(element);
  revealObserver.observe(element);
};
window.observeReveal = observeReveal;

document.querySelectorAll('.reveal, [data-split]').forEach(observeReveal);

/* ==========================================================================
   6. Filtres des projets
   ========================================================================== */
// Boutons de filtre disponibles sur la page des projets.
const filterButtons = [...document.querySelectorAll('[data-filter]')];
// Cartes de projets qui seront affichées ou masquées selon le filtre actif.
const projectCards = [...document.querySelectorAll('.project-card')];
// Message affiché lorsque aucun projet ne correspond au filtre.
const filterEmpty = document.querySelector('[data-filter-empty]');

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    // Le bouton actif détermine la catégorie affichée.
    const filter = button.dataset.filter;
    let visibleCount = 0;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    // Chaque carte compare ses catégories avec le filtre sélectionné.
    projectCards.forEach((card) => {
      const matches = filter === 'all' || card.dataset.category.split(' ').includes(filter);
      card.classList.toggle('is-hidden', !matches);
      if (matches) visibleCount += 1;
    });
    if (filterEmpty) filterEmpty.hidden = visibleCount !== 0;
  });
});

/* ==========================================================================
   7. Validation du formulaire de contact
   ========================================================================== */
// Formulaire de contact présent uniquement sur la page Contact.
const contactForm = document.querySelector('#contact-form');

// Règles de validation des champs du formulaire avant son envoi.
const validators = {
  name: (value) => value.trim().length >= 2 ? '' : 'Indiquez votre nom.',
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Indiquez une adresse email valide.',
  subject: (value) => value.trim().length >= 3 ? '' : 'Ajoutez un sujet.',
  message: (value) => value.trim().length >= 12 ? '' : 'Votre message doit contenir au moins 12 caractères.'
};

// Valide un champ et synchronise son état visuel avec les attributs d'accessibilité.
const validateField = (field) => {
  const input = field.querySelector('input, textarea');
  const error = field.querySelector('.field-error');
  const message = validators[input.name]?.(input.value) || '';
  field.classList.toggle('has-error', Boolean(message));
  if (error) error.textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
};

// Valide les champs au moment où l'utilisateur les quitte ou les corrige.
contactForm?.querySelectorAll('.field').forEach((field) => {
  const input = field.querySelector('input, textarea');
  input.addEventListener('blur', () => validateField(field));
  input.addEventListener('input', () => {
    if (field.classList.contains('has-error')) validateField(field);
  });
});

// Simule l'envoi du formulaire et affiche un retour explicite à l'utilisateur.
contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = [...contactForm.querySelectorAll('.field')];
  const valid = fields.map(validateField).every(Boolean);
  const status = contactForm.querySelector('.form-status');
  if (!valid) {
    status.textContent = 'Vérifiez les champs indiqués avant d’envoyer votre message.';
    status.className = 'form-status is-error';
    fields.find((field) => field.classList.contains('has-error'))?.querySelector('input, textarea')?.focus();
    return;
  }
  status.textContent = 'Merci pour votre message. Je reviendrai vers vous rapidement.';
  status.className = 'form-status is-success';
  contactForm.reset();
  fields.forEach((field) => {
    field.classList.remove('has-error');
    field.querySelector('.field-error').textContent = '';
    field.querySelector('input, textarea').setAttribute('aria-invalid', 'false');
  });
});
