/* ==========================================================
   PORTFOLIO DE THÉO FOUCHARD – script.js
   1. Thème sombre / clair (data-theme, localStorage, prefers-color-scheme)
   2. Animations d'entrée avec IntersectionObserver
   3. Carrousel de projets (cartes générées depuis un tableau)
   4. Formulaire de contact (validation en direct + envoi Formspree)
   5. Menu burger (mobile)
   6. Compteur de visites (localStorage)
   7. CV gamifié : fiche de personnage et parcours
   8. Easter egg : code Konami
   ========================================================== */

(function () {
  'use strict';

  /* ---------- 1. THÈME SOMBRE / CLAIR ---------- */

  const STORAGE_KEY = 'theme';                 // clé utilisée dans localStorage
  const root = document.documentElement;       // la balise <html>
  const lightQuery = window.matchMedia('(prefers-color-scheme: light)');

  // Lit le choix mémorisé. try/catch : localStorage peut être bloqué (navigation privée…)
  function getStoredTheme() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (e) {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      /* on ignore : le thème marchera quand même, sans mémorisation */
    }
  }

  // Applique le thème sur <html> et met à jour le bouton (s'il existe déjà)
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);

    const button = document.getElementById('theme-toggle');
    if (button) {
      // Le label décrit l'action du bouton, pas l'état actuel
      const label = theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    }
  }

  // Priorité : choix mémorisé > préférence du système > sombre (thème Halo par défaut)
  const initialTheme = getStoredTheme() || (lightQuery.matches ? 'light' : 'dark');

  // Appliqué tout de suite (script chargé dans le <head>) pour éviter un flash de mauvais thème
  applyTheme(initialTheme);

  function initThemeToggle() {
    const button = document.getElementById('theme-toggle');
    if (!button) return;

    applyTheme(root.getAttribute('data-theme')); // synchronise le aria-label du bouton

    button.addEventListener('click', function () {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storeTheme(next);
    });

    // Tant que l'utilisateur n'a rien choisi, on suit les changements du système
    lightQuery.addEventListener('change', function (event) {
      if (!getStoredTheme()) applyTheme(event.matches ? 'light' : 'dark');
    });
  }

  /* ---------- 2. ANIMATIONS D'ENTRÉE ---------- */

  function initReveal() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Pas d'animation si l'utilisateur la refuse ou si le navigateur est trop ancien :
    // le contenu reste alors visible tel quel (la classe .reveal n'est jamais ajoutée).
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    // Contenu de chaque section + cartes (compétences, formulaire). Les projets ont leur propre carrousel.
    const targets = document.querySelectorAll('.section > .container, .form');

    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target); // l'animation ne se joue qu'une fois
        }
      });
    }, {
      threshold: 0.12,                  // déclenche quand 12 % de l'élément est visible
      rootMargin: '0px 0px -40px 0px'   // légèrement avant le bas de l'écran
    });

    targets.forEach(function (el) {
      // Léger décalage entre cartes voisines (0, 90, 180, 270 ms max)
      const index = Array.prototype.indexOf.call(el.parentElement.children, el);
      el.style.setProperty('--reveal-delay', Math.min(index, 3) * 90 + 'ms');

      el.classList.add('reveal'); // état de départ : transparent et décalé vers le bas
      observer.observe(el);
    });
  }

  /* ---------- 3. CARROUSEL DE PROJETS ---------- */

  // Données : pour ajouter un projet, ajoute un objet ici (lien: null = lien à venir,
  // image: null ou { src: 'images/bb8.jpg', alt: 'Description de l'image' })
  const PROJECTS = [
    {
      titre: 'Robot BB-8',
      description: 'Robot inspiré du droïde BB-8 de Star Wars, piloté par une carte Arduino.',
      categorie: 'Arduino',
      technologies: ['Arduino'],
      lien: null,
      image: null
    },
    {
      titre: 'Doigt articulé',
      description: 'Doigt mécanique articulé commandé par une carte Arduino.',
      categorie: 'Arduino',
      technologies: ['Arduino'],
      lien: null,
      image: null
    },
    {
      titre: 'Projet Red',
      description: 'Projet de programmation réalisé en Go.',
      categorie: 'Go',
      technologies: ['Go'],
      lien: null,
      image: null
    }
  ];

  const AUTOPLAY_DELAY = 5000; // millisecondes entre deux défilements automatiques

  // Filtres : « Tous » + catégories (liste fixe, pour afficher aussi celles encore sans projet)
  const ALL = 'Tous';
  const CATEGORIES = ['Arduino', 'Go'];

  // Fabrique un élément avec classe et texte (textContent : jamais de innerHTML)
  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  // Liste des technologies (<ul class="tags">)
  function createTags(technologies) {
    const list = createEl('ul', 'tags');
    list.setAttribute('aria-label', 'Technologies');
    technologies.forEach(function (name) {
      list.append(createEl('li', null, name));
    });
    return list;
  }

  // Lien du projet (null s'il n'y en a pas : rien n'est affiché)
  function createLink(project) {
    if (!project.lien) return null;
    const link = createEl('a', 'project__link', 'Voir le projet');
    link.href = project.lien;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', 'Voir le projet ' + project.titre);
    return link;
  }

  // Carte complète d'un projet
  function createCard(project, position, total) {
    const card = createEl('article', 'project');
    card.setAttribute('role', 'group');
    card.setAttribute('aria-roledescription', 'diapositive');
    card.setAttribute('aria-label', (position + 1) + ' sur ' + total);

    if (project.image) {
      const figure = createEl('figure', 'project__media');
      const img = document.createElement('img');
      img.src = project.image.src;
      img.alt = project.image.alt;
      img.loading = 'lazy';
      figure.append(img);
      card.append(figure);
    }

    const body = createEl('div', 'project__body');
    body.append(
      createEl('span', 'project__category', project.categorie),
      createEl('h3', null, project.titre),
      createEl('p', null, project.description),
      createTags(project.technologies)
    );
    const link = createLink(project);
    if (link) body.append(link);
    card.append(body);
    return card;
  }

  function initCarousel() {
    const carousel = document.getElementById('carousel');
    const track = document.getElementById('carousel-track');
    const controls = document.getElementById('carousel-controls');
    const dotsBox = document.getElementById('carousel-dots');
    const viewport = carousel.querySelector('.carousel__viewport');
    const empty = document.getElementById('carousel-empty');
    const filtersBox = document.getElementById('carousel-filters');
    if (!carousel || !track) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Mêmes seuils que le CSS : 601 px (2 cartes) et 901 px (3 cartes)
    const breakpoints = [window.matchMedia('(min-width: 601px)'), window.matchMedia('(min-width: 901px)')];
    const holds = { hover: false, focus: false };              // raisons de mettre l'autoplay en pause
    let index = 0;       // numéro de la première carte visible
    let perView = 1;     // nombre de cartes visibles (lu dans le CSS)
    let timer = null;
    let dots = [];
    let cards = [];                 // cartes actuellement affichées (liste filtrée)
    const filterButtons = [];

    // Filtre : recalcule la liste, repart de la première carte, met à jour points et message
    function applyFilter(category) {
      const list = category === ALL
        ? PROJECTS
        : PROJECTS.filter(function (project) { return project.categorie === category; });

      cards = list.map(function (project, i) { return createCard(project, i, list.length); });
      track.replaceChildren(...cards);
      index = 0; // retour à la première carte

      // Catégorie vide : on cache le carrousel et on affiche un message clair
      viewport.hidden = list.length === 0;
      empty.textContent = list.length === 0
        ? 'Aucun projet dans la catégorie « ' + category + ' » pour le moment.'
        : '';

      // Un seul bouton de filtre « pressé » à la fois (style + lecteurs d'écran)
      filterButtons.forEach(function (button) {
        button.setAttribute('aria-pressed', button.dataset.category === category ? 'true' : 'false');
      });

      buildDots();       // le nombre de positions dépend de la liste filtrée
      render();
      updateAutoplay();  // coupé automatiquement s'il n'y a rien à faire défiler
    }

    // Crée les boutons « Tous » + une catégorie chacun
    function buildFilters() {
      [ALL].concat(CATEGORIES).forEach(function (category) {
        const button = createEl('button', 'filter-btn', category);
        button.type = 'button';
        button.dataset.category = category;
        button.addEventListener('click', function () { applyFilter(category); });
        filtersBox.append(button);
        filterButtons.push(button);
      });
    }

    // Position maximale : sans carte en trop (ex. 3 projets, 3 visibles), il n'y a rien à faire défiler
    function maxIndex() {
      return Math.max(0, cards.length - perView);
    }

    // Met à jour l'affichage : décalage du rail, cartes accessibles, point actif
    function render() {
      track.style.setProperty('--index', index);
      cards.forEach(function (card, i) {
        // inert : les cartes hors champ ne sont ni focusables ni lues par les lecteurs d'écran
        card.inert = i < index || i >= index + perView;
      });
      dots.forEach(function (dot, i) {
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
    }

    // Va à une position, en bouclant aux extrémités
    function goTo(target) {
      const max = maxIndex();
      const hadFocus = track.contains(document.activeElement);
      index = target > max ? 0 : target < 0 ? max : target;
      render();
      if (hadFocus) carousel.focus(); // le focus ne se perd pas si sa carte est masquée
    }

    // Crée un point par position possible
    function buildDots() {
      dotsBox.replaceChildren();
      dots = [];
      for (let i = 0; i <= maxIndex(); i++) {
        const dot = createEl('button', 'carousel__dot');
        dot.type = 'button';
        dot.setAttribute('aria-label', perView > 1
          ? 'Afficher les projets à partir du n°' + (i + 1)
          : 'Afficher le projet n°' + (i + 1));
        dot.addEventListener('click', function () { goTo(i); });
        dotsBox.append(dot);
        dots.push(dot);
      }
      controls.hidden = maxIndex() === 0;
    }

    // --- Défilement automatique ---
    function stopAutoplay() {
      clearInterval(timer);
      timer = null;
    }

    function startAutoplay() {
      stopAutoplay();
      if (reduceMotion || maxIndex() === 0) return;
      timer = setInterval(function () { goTo(index + 1); }, AUTOPLAY_DELAY);
    }

    // Autoplay actif seulement si la souris est ailleurs, le focus clavier aussi et l'onglet visible
    function updateAutoplay() {
      if (holds.hover || holds.focus || document.hidden) stopAutoplay();
      else startAutoplay();
    }

    // --- Événements ---
    document.getElementById('carousel-prev').addEventListener('click', function () { goTo(index - 1); });
    document.getElementById('carousel-next').addEventListener('click', function () { goTo(index + 1); });

    // Flèches gauche/droite quand le focus est dans le carrousel
    carousel.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(index - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); goTo(index + 1); }
    });

    // Pause au survol
    carousel.addEventListener('mouseenter', function () { holds.hover = true; updateAutoplay(); });
    carousel.addEventListener('mouseleave', function () { holds.hover = false; updateAutoplay(); });

    // Pause aussi pour la navigation au clavier (pas après un simple clic de souris)
    carousel.addEventListener('focusin', function (event) {
      holds.focus = event.target.matches(':focus-visible');
      updateAutoplay();
    });
    carousel.addEventListener('focusout', function () { holds.focus = false; updateAutoplay(); });

    document.addEventListener('visibilitychange', updateAutoplay);

    // Changement de taille d'écran : 1 <-> 2 <-> 3 cartes
    function updateLayout() {
      perView = Number(getComputedStyle(carousel).getPropertyValue('--per-view')) || 1;
      index = Math.min(index, maxIndex());
      buildDots();
      render();
      updateAutoplay();
    }
    breakpoints.forEach(function (query) { query.addEventListener('change', updateLayout); });

    updateLayout();   // lit le nombre de cartes visibles dans le CSS
    buildFilters();
    applyFilter(ALL); // affichage initial : tous les projets
  }

  /* ---------- 4. FORMULAIRE DE CONTACT ---------- */

  const MESSAGE_MIN = 20;
  const MESSAGE_MAX = 500;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/; // format simple : texte@domaine.extension

  // Règles par champ (clé = id du champ). Chaque règle renvoie '' si valide, sinon le message d'erreur.
  const RULES = {
    nom: function (value) {
      return value.length >= 2 ? '' : 'Le nom doit contenir au moins 2 caractères.';
    },
    email: function (value) {
      return EMAIL_PATTERN.test(value) ? '' : 'Saisis une adresse e-mail valide (ex. prenom@exemple.fr).';
    },
    sujet: function (value) {
      return value.length >= 3 ? '' : 'Le sujet doit contenir au moins 3 caractères.';
    },
    message: function (value) {
      if (value.length < MESSAGE_MIN) {
        return 'Le message doit contenir au moins ' + MESSAGE_MIN + ' caractères (' + value.length + ' actuellement).';
      }
      if (value.length > MESSAGE_MAX) {
        return 'Le message ne doit pas dépasser ' + MESSAGE_MAX + ' caractères.';
      }
      return '';
    }
  };

  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    form.noValidate = true; // on remplace les bulles du navigateur par nos messages
    const submitBtn = document.getElementById('submit-btn');
    const status = document.getElementById('form-status');
    const counter = document.getElementById('message-count');
    const fields = Object.keys(RULES).map(function (id) { return document.getElementById(id); });
    const touched = {}; // champs déjà quittés (les erreurs ne s'affichent qu'à partir de là)

    // Message d'erreur d'un champ ('' si valide). trim() : les espaces seuls ne comptent pas.
    function errorOf(field) {
      return RULES[field.id](field.value.trim());
    }

    function allValid() {
      return fields.every(function (field) { return errorOf(field) === ''; });
    }

    // Affiche l'état d'un champ : texte d'erreur (textContent, jamais innerHTML), aria-invalid, bordure
    function showState(field) {
      const error = errorOf(field);
      document.getElementById(field.id + '-error').textContent = error;
      field.setAttribute('aria-invalid', error ? 'true' : 'false');
      field.classList.toggle('is-valid', !error);
    }

    function updateCounter() {
      const length = document.getElementById('message').value.trim().length;
      counter.textContent = length + ' / ' + MESSAGE_MAX;
      counter.classList.toggle('is-over', length > MESSAGE_MAX);
    }

    // Bouton actif seulement si tout est valide (vérification silencieuse)
    function updateButton() {
      submitBtn.disabled = !allValid();
    }

    function setStatus(state, text) {
      status.dataset.state = state;
      status.textContent = text;
    }

    function setSending(isSending) {
      submitBtn.textContent = isSending ? 'Envoi en cours…' : 'Envoyer le message';
      if (isSending) submitBtn.disabled = true;
      else updateButton();
    }

    // Remet le formulaire à zéro après un envoi réussi
    function resetForm() {
      form.reset();
      fields.forEach(function (field) {
        field.removeAttribute('aria-invalid');
        field.classList.remove('is-valid');
        document.getElementById(field.id + '-error').textContent = '';
        touched[field.id] = false;
      });
      updateCounter();
      updateButton();
    }

    // Validation en direct : input (pendant la frappe) et blur (en quittant le champ)
    fields.forEach(function (field) {
      field.addEventListener('input', function () {
        status.textContent = '';                         // on efface l'ancien résultat d'envoi
        if (!errorOf(field)) touched[field.id] = true;   // dès qu'il est valide, on suit ses changements
        if (touched[field.id]) showState(field);
        if (field.id === 'message') updateCounter();
        updateButton();
      });
      field.addEventListener('blur', function () {
        touched[field.id] = true;
        showState(field);
      });
    });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      // Vérification finale : on affiche toutes les erreurs et on place le focus sur la première
      fields.forEach(function (field) { touched[field.id] = true; showState(field); });
      const firstInvalid = fields.find(function (field) { return errorOf(field) !== ''; });
      if (firstInvalid) { firstInvalid.focus(); return; }

      // Honeypot rempli = robot : on fait semblant de réussir, sans rien envoyer
      if (document.getElementById('website').value) {
        resetForm();
        setStatus('success', 'Merci ! Ton message a bien été envoyé.');
        return;
      }

      // Adresse du service (attribut action du formulaire) : à configurer avant la mise en ligne
      const endpoint = form.getAttribute('action');
      if (!endpoint || endpoint.indexOf('VOTRE_ID') !== -1) {
        console.warn('Formspree non configuré : remplace VOTRE_ID dans l’attribut action du formulaire.');
        setStatus('error', 'L’envoi est indisponible pour le moment. Écris-moi directement par e-mail.');
        return;
      }

      setSending(true);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' } // Formspree répond en JSON, sans redirection
        });
        if (!response.ok) throw new Error('Réponse HTTP ' + response.status);
        resetForm();
        setStatus('success', 'Merci ! Ton message a bien été envoyé, je te réponds rapidement.');
      } catch (error) {
        setStatus('error', 'L’envoi a échoué. Réessaie dans un instant ou écris-moi directement par e-mail.');
      } finally {
        setSending(false);
      }
    });

    updateCounter();
    updateButton(); // bouton désactivé dès le chargement
  }

  /* ---------- 5. MENU BURGER (mobile) ---------- */

  function initNavMenu() {
    const burger = document.getElementById('nav-burger');
    const list = document.getElementById('nav-list');
    if (!burger || !list) return;

    const header = burger.closest('.site-header');
    const tabletQuery = window.matchMedia('(min-width: 601px)'); // même seuil que le CSS

    // Ouvre/ferme le menu et tient à jour les attributs d'accessibilité
    function setOpen(isOpen) {
      list.classList.toggle('is-open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
      burger.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
    }

    burger.addEventListener('click', function () {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });

    // Un clic sur un lien ferme le menu (la page défile vers la section)
    list.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    // Échap ferme le menu et rend le focus au bouton
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        burger.focus();
      }
    });

    // Un clic en dehors de la barre ferme aussi le menu
    document.addEventListener('click', function (event) {
      if (!header.contains(event.target)) setOpen(false);
    });

    // Passage à une grande largeur : on remet l'état du menu à zéro
    tabletQuery.addEventListener('change', function () { setOpen(false); });
  }

  /* ---------- 6. COMPTEUR DE VISITES ---------- */

  // ATTENTION : ce compteur est LOCAL à un navigateur. Il est stocké dans le localStorage de CE
  // navigateur, sur CET appareil : il compte combien de fois CE visiteur a chargé la page, pas le nombre
  // total de visiteurs du site (il faudrait pour cela un serveur ou un service de statistiques).
  function initVisitCounter() {
    const output = document.getElementById('visit-counter');
    if (!output) return;

    try {
      const previous = parseInt(localStorage.getItem('visitCount'), 10); // NaN si rien n'est stocké
      const count = (previous >= 0 ? previous : 0) + 1;
      localStorage.setItem('visitCount', String(count));
      output.textContent = 'Visite n° ' + count;
    } catch (error) {
      // localStorage indisponible (navigation privée, stockage bloqué…) : on n'affiche rien,
      // le paragraphe vide est masqué par le CSS (:empty)
    }
  }

  /* ---------- 7. CV GAMIFIÉ ---------- */

  // >>> DONNÉES À MODIFIER : tout le contenu de la section vient d'ici <<<
  const CV_DATA = {
    joueur: {
      nom: 'Théo Fouchard',
      classe: 'Spartan développeur',
      formation: 'Bachelor 1 Informatique · Ynov Bordeaux'
    },
    // Liste des compétences affichées dans « Caractéristiques » : ajoute ou retire des noms ici.
    competences: [
      { nom: 'Arduino' },
      { nom: 'HTML / CSS / JS' },
      { nom: 'Go' },
      { nom: 'Anglais' }
    ],
    // Étapes du parcours. statut : 'terminee' | 'en-cours' | 'verrouillee'.
    // periode est facultative : sans elle, seul le lieu s'affiche.
    parcours: [
      {
        titre: 'Bac STI2D, spécialité SIN',
        lieu: 'Lycée Jaufré Rudel, Blaye',
        description: 'Bac technologique, spécialité Systèmes d’information et numérique (SIN) : c’est là que j’ai découvert l’Arduino.',
        statut: 'terminee'
      },
      {
        titre: 'Stage découverte à Ynov',
        lieu: 'Ynov Campus',
        periode: '2 jours',
        description: 'Création d’un simulateur Pokémon en JavaScript.',
        statut: 'terminee'
      },
      {
        titre: 'Stage maintenance informatique',
        lieu: 'A2F Informatique',
        periode: '2 semaines',
        description: 'Stage de maintenance informatique en entreprise.',
        statut: 'terminee'
      },
      {
        titre: 'Bachelor Informatique',
        lieu: 'Ynov Bordeaux',
        periode: 'Première année en cours',
        description: 'Développement web, Go et ce portfolio : mes projets sont dans la section Projets.',
        statut: 'en-cours'
      },
      {
        titre: 'Bachelor 2 Informatique',
        lieu: 'Ynov Bordeaux',
        periode: 'À débloquer',
        description: 'Prochaine étape du parcours.',
        statut: 'verrouillee'
      }
    ]
  };

  const STATUS_LABELS = {
    'terminee': 'Étape validée',
    'en-cours': 'Étape en cours',
    'verrouillee': 'Étape à débloquer'
  };

  // Fiche de personnage : nom, classe et compétences
  function createSheet() {
    const player = CV_DATA.joueur;
    const sheet = createEl('article', 'sheet');

    const titleBar = createEl('div', 'sheet__bar', 'spartan@ynov:~$ cat fiche.txt');
    titleBar.setAttribute('aria-hidden', 'true');
    titleBar.append(createEl('span', 'cursor'));

    const body = createEl('div', 'sheet__body');
    const stats = createEl('ul', 'stats');
    CV_DATA.competences.forEach(function (skill) {
      stats.append(createEl('li', 'stat', skill.nom));
    });

    body.append(
      createEl('h3', null, player.nom),
      createEl('p', 'sheet__class', player.classe + ' · ' + player.formation),
      createEl('h4', null, 'Caractéristiques'),
      stats
    );
    sheet.append(titleBar, body);
    return sheet;
  }

  // Une étape de la timeline du parcours
  function createQuest(quest, animate) {
    const item = createEl('li', 'quest quest--' + quest.statut);
    if (animate) item.classList.add('is-pending');

    const marker = createEl('span', 'quest__marker', quest.statut === 'terminee' ? '✓' : quest.statut === 'en-cours' ? '▶' : '?');
    marker.setAttribute('aria-hidden', 'true');

    const card = createEl('div', 'quest__card');
    const meta = createEl('p', 'quest__meta', quest.periode ? quest.lieu + ' · ' + quest.periode : quest.lieu);
    card.append(createEl('h4', null, quest.titre), meta, createEl('p', null, quest.description));

    const foot = createEl('div', 'quest__foot');
    foot.append(
      createEl('span', 'quest__tag', STATUS_LABELS[quest.statut])
    );
    card.append(foot);
    item.append(marker, card);
    return item;
  }

  // Exécute callback(élément) quand chaque élément entre à l'écran (tout de suite si pas d'animation)
  function whenVisible(elements, callback, threshold, animate) {
    if (!animate) { elements.forEach(callback); return; }
    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { callback(entry.target); obs.unobserve(entry.target); }
      });
    }, { threshold: threshold });
    elements.forEach(function (el) { observer.observe(el); });
  }

  function initCv() {
    const root = document.getElementById('cv');
    if (!root) return;

    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window;

    const sheet = createSheet();
    const side = createEl('div', 'cv__side'); // colonne qui s'étire sur la hauteur du parcours : la fiche y reste « collée »
    side.append(sheet);

    const questsBox = createEl('div', 'cv__quests');
    const questList = createEl('ol', 'quests');
    const questItems = CV_DATA.parcours.map(function (quest) { return createQuest(quest, animate); });
    questList.append(...questItems);
    questsBox.append(createEl('h3', null, 'Parcours'), questList);

    root.append(side, questsBox);

    // Chaque étape du parcours se « débloque » quand on arrive à sa hauteur
    whenVisible(questItems, function (el) {
      el.classList.remove('is-pending');
      el.classList.add('is-unlocked');
    }, 0.5, animate);
  }

  /* ---------- 8. EASTER EGG : CODE KONAMI ---------- */

  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];

  function initEasterEgg() {
    const toast = createEl('div', 'toast');
    toast.setAttribute('role', 'status');
    document.body.append(toast);

    let progress = 0;          // nombre de touches correctes déjà tapées
    let previousTheme = 'dark';
    let timer = null;

    function say(text) {
      toast.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(function () { toast.textContent = ''; }, 3500);
    }

    function toggleSpartanMode() {
      const current = root.getAttribute('data-theme');
      if (current === 'spartan') {
        applyTheme(previousTheme);
        say('Mode Spartan désactivé.');
      } else {
        previousTheme = current;
        applyTheme('spartan'); // volontairement non mémorisé : c'est un secret temporaire
        say('Code Konami activé : mode Spartan débloqué !');
      }
    }

    document.addEventListener('keydown', function (event) {
      if (/^(input|textarea|select)$/i.test(event.target.tagName)) return; // pas pendant la saisie
      const key = event.key.toLowerCase();
      progress = key === KONAMI[progress] ? progress + 1 : (key === KONAMI[0] ? 1 : 0);
      if (progress === KONAMI.length) {
        progress = 0;
        toggleSpartanMode();
      }
    });
  }

  /* ---------- LANCEMENT (quand le HTML est chargé) ---------- */
  function init() {
    initThemeToggle();
    initReveal();
    initCarousel();
    initContactForm();
    initNavMenu();
    initVisitCounter();
    initCv();
    initEasterEgg();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();