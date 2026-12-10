// Contenu du « scanner de compétences » de l'accueil.
// Chaque entrée relie un groupe du modèle 3D (clé `group`, voir tools/anatomy) à une compétence.
// Les liens sont relatifs à la page d'accueil.

export const SKILLS = [
  {
    group: 'brain',
    icon: '🧠',
    organ: 'Cerveau',
    code: 'C2',
    title: 'Optimiser des applications',
    level: 'Niveau 2 validé',
    text: "Analyser un problème avec méthode, comparer des approches en complexité et choisir les algorithmes et structures de données adaptés.",
    proofs: [
      { label: 'Pokémon TCG', href: 'pages/projets/projet-pokemon-tcg.html', detail: 'algorithmes de gestion des cartes, des effets et des tours' },
      { label: 'YGGAMES CTF', href: 'pages/projets/projet-ctf.html', detail: 'organisation des défis, scores et joueurs' },
    ],
  },
  {
    group: 'skeleton',
    icon: '🦴',
    organ: 'Squelette',
    code: 'C1',
    title: "Réaliser un développement d'application",
    level: 'Niveau 3 en cours (BUT3)',
    text: "La structure qui tient tout : architecture MVC, programmation orientée objet, conception UML, du cahier des charges à l'application complète.",
    proofs: [
      { label: 'EcoCoin', href: 'pages/projets/projet-ecocoin.html', detail: 'MVC PHP complet : produits, panier, commandes' },
      { label: 'Pokémon TCG', href: 'pages/projets/projet-pokemon-tcg.html', detail: 'moteur Java et interface JavaFX en MVC' },
    ],
  },
  {
    group: 'eyes',
    icon: '👁️',
    organ: 'Yeux',
    code: 'C1',
    title: 'Interfaces, UX et accessibilité',
    level: 'Apprentissages AC 1.4 et AC 2.2',
    text: "Concevoir des interfaces claires et responsives, pensées pour tous : contrastes, filtres daltoniens, animations sans risque.",
    proofs: [
      { label: 'YGGAMES CTF', href: 'pages/projets/projet-ctf.html', detail: 'design complet et filtres pour 3 types de daltonisme' },
      { label: 'CliqueClaque', href: 'pages/projets/cliqueclaque.html', detail: 'identité visuelle et interfaces du jeu' },
    ],
  },
  {
    group: 'blood',
    icon: '🩸',
    organ: 'Système sanguin',
    code: 'C4',
    title: "Gérer des données de l'information",
    level: 'Niveau 2 validé',
    text: "Les données circulent partout : schémas relationnels, requêtes SQL, optimisation (index, jointures) et sécurité des données.",
    proofs: [
      { label: 'EcoCoin', href: 'pages/projets/projet-ecocoin.html', detail: 'base MySQL, comptes clients, mots de passe hachés' },
    ],
  },
  {
    group: 'nerves',
    icon: '⚡',
    organ: 'Système nerveux',
    code: 'C3',
    title: 'Administrer des systèmes communicants',
    level: 'Niveau 2 validé',
    text: "Faire communiquer les machines : Linux, serveurs web, conteneurs Docker, reverse proxy et réseau.",
    proofs: [
      { label: 'YGGAMES CTF', href: 'pages/projets/projet-ctf.html', detail: 'plateforme CTFd conteneurisée sur VPS, reverse proxy' },
    ],
  },
  {
    group: 'heart',
    icon: '🫀',
    organ: 'Cœur',
    code: '♥',
    title: 'Ma motivation : la santé',
    level: 'Objectif : Master Bio-Informatique',
    text: "Ce qui me fait avancer : mettre l'informatique au service de la médecine et de la recherche.",
    proofs: [
      { label: 'Stage GCSMS-ISI', href: '#experience', detail: 'évolution du logiciel santé ISI-CARE' },
      { label: 'LifePulse', href: '#projects', detail: 'mon application santé, en cours de développement' },
    ],
  },
  {
    group: 'hands',
    icon: '🤝',
    organ: 'Mains',
    code: 'C5 · C6',
    title: 'Conduire un projet et collaborer',
    level: 'Niveau 3 en cours (BUT3)',
    text: "Construire à plusieurs : méthode Agile, planification, Git, et livrer sous contrainte de temps.",
    proofs: [
      { label: 'YGGAMES CTF', href: 'pages/projets/projet-ctf.html', detail: 'équipe de 4 pendant 4 mois, en sprints' },
      { label: 'NIRD Résistance', href: 'pages/projets/resistance.html', detail: 'en duo pendant la Nuit de l’Info' },
      { label: 'CliqueClaque', href: 'pages/projets/cliqueclaque.html', detail: 'jeu créé en 30 h à la Code Game Jam' },
    ],
  },
];
