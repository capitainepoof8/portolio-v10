// Référence vers le document courant, utilisée pour appliquer les états de transition.
const body = document.body;
// Élément d'en-tête dont l'apparence change après le défilement.
const header = document.querySelector('[data-header]');
// Bouton/menu mobile conservé pour les pages qui utilisent cette navigation.
const menuToggle = document.querySelector('.menu-toggle');
// Liens de navigation qui doivent refléter la page actuellement ouverte.
const navLinks = [...document.querySelectorAll('.nav-link[data-page]')];
// Éléments dont l'année est remplie automatiquement côté JavaScript.
const yearElements = document.querySelectorAll('.current-year, #current-year');
// Boutons de filtre disponibles sur la page des projets.
const filterButtons = [...document.querySelectorAll('[data-filter]')];
// Cartes de projets qui seront affichées ou masquées selon le filtre actif.
const projectCards = [...document.querySelectorAll('.project-card')];
// Message affiché lorsque aucun projet ne correspond au filtre.
const filterEmpty = document.querySelector('[data-filter-empty]');
// Formulaire de contact présent uniquement sur la page Contact.
const contactForm = document.querySelector('#contact-form');
// Respect de la préférence système qui demande de réduire les animations.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Titres et textes dont chaque mot reçoit une animation d'apparition.
const textTargets = [...document.querySelectorAll('main h1, main h2, main .eyebrow, main .hero-intro, main .page-hero-lead, .big-nav-link')];

// Découpe un titre en mots afin de les révéler progressivement sans modifier son accessibilité.
const prepareTextReveal = (element) => {
  // Évite de préparer deux fois le même élément lorsqu'il est observé à nouveau.
  if (element.dataset.textPrepared) return;
  // Marque l'élément et conserve une version lisible pour les lecteurs d'écran.
  element.dataset.textPrepared = 'true';
  element.classList.add('text-reveal');
  element.setAttribute('aria-label', element.textContent.replace(/^\s*\d+/, '').replace(/\s+/g, ' ').trim());
  // Le TreeWalker parcourt aussi les textes imbriqués dans les liens de navigation.
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  // Chaque mot reçoit un index utilisé par le délai CSS de l'animation.
  let index = 0;
  textNodes.forEach((node) => {
    // Ignore les nœuds qui ne contiennent que des espaces.
    if (!node.nodeValue.trim()) return;
    const fragment = document.createDocumentFragment();
    // Sépare les mots des espaces pour conserver exactement la mise en forme du texte.
    node.nodeValue.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/\s+/.test(part)) {
        fragment.append(document.createTextNode(part));
        return;
      }
      // Les mots sont encapsulés individuellement pour permettre un mouvement vertical.
      const word = document.createElement('span');
      word.className = 'text-reveal-word';
      word.style.setProperty('--reveal-index', Math.min(index, 12));
      word.textContent = part;
      fragment.append(word);
      index += 1;
    });
    node.replaceWith(fragment);
  });
};

// Lance les animations d'entrée uniquement si l'utilisateur ne les a pas désactivées.
if (!reduceMotion) {
  body.classList.add('has-text-reveal');
  textTargets.forEach(prepareTextReveal);
  body.classList.add('page-enter');
  requestAnimationFrame(() => body.classList.add('page-enter-active'));
  // Retire les classes après la fin du fade-up global.
  window.setTimeout(() => body.classList.remove('page-enter', 'page-enter-active'), 950);
}

// Lit la page déclarée dans l'attribut data-page du document.
const currentPage = body?.dataset.page;
// Le home rejoue ses apparitions lorsque l'utilisateur remonte dans la page.
const isHomePage = currentPage === 'home';
// Maintient automatiquement l'année du portfolio à jour.
yearElements.forEach((element) => { element.textContent = new Date().getFullYear(); });

// Marque le lien correspondant à la page actuelle lorsqu'une navigation compacte existe.
if (currentPage) {
  navLinks.forEach((link) => link.classList.toggle('is-active', link.dataset.page === currentPage));
}

// Déclenche la sortie animée avant de changer réellement de document.
const goTo = (href) => {
  // Une préférence de mouvement réduit doit naviguer sans délai artificiel.
  if (reduceMotion) {
    window.location.href = href;
    return;
  }

  // Le CSS masque et déplace doucement la page actuelle avant la navigation.
  body.classList.add('page-leaving');
  window.setTimeout(() => { window.location.href = href; }, 780);
};

// Vérifie qu'un lien pointe vers une page HTML interne du portfolio.
const isInternalPage = (link) => {
  if (!link.href || link.target === '_blank' || link.hasAttribute('download')) return false;
  const url = new URL(link.href, window.location.href);
  return url.origin === window.location.origin && url.pathname.endsWith('.html');
};

// Intercepte les liens internes pour appliquer la transition avant le changement de page.
document.querySelectorAll('a.page-link').forEach((link) => {
  link.addEventListener('click', (event) => {
    // Laisse le navigateur gérer les ouvertures externes et les clics avec modificateur.
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !isInternalPage(link)) return;
    event.preventDefault();
    const url = new URL(link.href, window.location.href);
    // Mémorise la page d'origine pour que le bouton de fermeture de la navigation y retourne.
    if (url.pathname.endsWith('/nav.html') || url.pathname.endsWith('\\nav.html')) {
      sessionStorage.setItem('portfolio-return-page', window.location.href);
    }
    goTo(url.href);
  });
});

// Retourne vers la page visitée avant l'ouverture de l'écran de navigation.
const backFromNavigation = () => {
  const returnPage = sessionStorage.getItem('portfolio-return-page') || 'home.html';
  sessionStorage.removeItem('portfolio-return-page');
  goTo(returnPage);
};

// Active le bouton de fermeture uniquement lorsqu'il existe sur nav.html.
document.querySelector('[data-nav-back]')?.addEventListener('click', backFromNavigation);

// Réduit l'en-tête lorsque l'utilisateur a commencé à faire défiler la page.
window.addEventListener('scroll', () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 24);
}, { passive: true });

// Regroupe les éléments à révéler au chargement ou lorsqu'ils entrent dans la fenêtre.
const revealElements = [...document.querySelectorAll('.reveal')];
const animationTargets = [...new Set([...revealElements, ...textTargets])];
// IntersectionObserver évite de jouer les animations avant que le contenu soit visible.
if ('IntersectionObserver' in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      // Chaque entrée active ou réinitialise son animation selon sa visibilité.
      const visibleClass = entry.target.classList.contains('text-reveal') ? 'is-text-visible' : 'is-visible';
      entry.target.classList.toggle(visibleClass, entry.isIntersecting);
      entry.target.querySelectorAll?.('.text-reveal').forEach((element) => element.classList.toggle('is-text-visible', entry.isIntersecting));

      // Les autres pages jouent leur animation une seule fois ; le home reste observé pour le retour vers le haut.
      if (entry.isIntersecting && !isHomePage) observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  animationTargets.forEach((element) => revealObserver.observe(element));
} else {
  // Affiche immédiatement le contenu si l'observateur n'est pas disponible ou si les animations sont réduites.
  revealElements.forEach((element) => element.classList.add('is-visible'));
  textTargets.forEach((element) => element.classList.add('is-text-visible'));
}

// Filtre les cartes de projets sans recharger la page.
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