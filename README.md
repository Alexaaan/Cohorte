# Cohorte

**Cohorte** est une application desktop native construite avec Electron, React et TypeScript.  
Elle sert de tableau de bord local pour organiser des agents IA, préparer un espace de données projet et simuler l’exécution de missions autour de fichiers locaux.

L’objectif du projet est de proposer une interface simple pour centraliser :

- la supervision des agents ;
- la gestion d’un dossier projet local ;
- la création et l’édition de fichiers de contexte ;
- la simulation de missions avec génération de rapports ;
- la préparation d’une future orchestration multi-agents.

## Présentation générale

Cohorte fonctionne comme une application de bureau installable sous Windows.  
L’utilisateur travaille dans une interface fenêtrée et manipule directement des fichiers locaux via le **Project Data System**.

Le projet repose sur une architecture séparée :

- **Frontend React** : pages, composants UI, viewmodels Zustand ;
- **Backend Electron** : IPC, accès fichiers, services applicatifs ;
- **Services locaux** : configuration des agents, stockage SQLite des sessions, gestion du Project Data ;
- **Types partagés** : contrats TypeScript communs entre frontend et backend.

## Fonctionnalités implémentées

### Application desktop

- Application Electron exécutable localement.
- Build Windows via Electron Builder.
- Génération d’un installeur `Cohorte-Setup-1.0.0.exe`.
- Icône applicative configurée avec `build/icon.ico`.
- Chargement du frontend React depuis le dossier `dist/frontend`.

### Mission Dashboard

- Vue synthétique de l’état global du projet.
- Affichage du nombre total d’agents.
- Distinction entre agents managers et agents liés.
- Affichage du nombre total de sessions.
- Calcul du taux de réussite des sessions.
- Affichage du nombre de fichiers et dossiers suivis dans le Project Data System.
- Affichage du niveau de complétude du contexte projet.
- Affichage du mode de stockage : sandbox ou dossier local lié.
- Affichage de la stack détectée depuis `project_context.json`.
- Liste des dernières missions/sessions exécutées.

### Agents Hangar

- Liste des agents configurés.
- Recherche d’un agent par nom ou rôle.
- Création d’un nouvel agent depuis une page dédiée.
- Modification d’un agent existant depuis une page dédiée.
- Page **Agent Designer** pour construire un agent IA plus clairement.
- Configuration de l’identité de l’agent : nom, identifiant, rôle, niveau, manager et projet cible.
- Configuration visuelle de l’agent : couleur et avatar.
- Ajout d’une description métier pour expliquer quand utiliser l’agent.
- Ajout d’un prompt système personnalisé pour définir son comportement.
- Prévisualisation live de la carte agent pendant la création ou la modification.
- Score de préparation indiquant si l’agent est suffisamment décrit et exploitable.
- Suppression d’un agent.
- Clonage d’un agent.
- Sélection d’un agent pour voir son espace de travail.
- Affichage des métriques globales :
  - nombre d’agents ;
  - agents en mission ;
  - taux de succès global ;
  - agents bloqués ;
  - agents sans manager.
- Affichage du statut d’un agent : inactif, en mission, succès, erreur ou bloqué.
- Lancement d’une mission simulée depuis un agent.
- Arrêt manuel d’une mission.
- Génération d’un rapport de mission dans le Project Data System lorsque le dossier natif est lié.
- Les rapports de mission sont horodatés dans leur nom afin d’éviter l’écrasement des anciens fichiers.
- Génération d’un incident lorsqu’une mission est arrêtée et qu’un dossier natif est lié.

### Project Data System

- Explorateur de fichiers intégré.
- Mode sandbox interne à l’application.
- Liaison possible avec un dossier local natif de l’utilisateur.
- Création de fichiers.
- Création de dossiers.
- Renommage de fichiers ou dossiers.
- Suppression de fichiers ou dossiers.
- Corbeille interne pour restaurer des éléments supprimés.
- Ouverture d’un fichier local natif.
- Édition de fichiers texte dans une page dédiée.
- Sauvegarde de fichiers.
- Sauvegarde sous un nouvel emplacement local.
- Historique interne des sauvegardes de fichiers.
- Lecture des métadonnées : taille, date de modification, extension.
- Affichage des fichiers récents.
- Affichage de la santé des dossiers projet.
- Affichage du contexte depuis `project_context.json`.
- Initialisation du Project Data depuis des templates.
- Templates disponibles :
  - projet simple ;
  - orchestration IA.

### Page fichier

- Ouverture d’un fichier du Project Data System.
- Affichage du nom, chemin, taille et date de modification.
- Édition du contenu texte.
- Sauvegarde dans le Project Data System.
- Sauvegarde vers un fichier natif via le système de fichiers.
- Support de lecture base64 pour certains formats.
- Mise à jour du titre de fenêtre avec le fichier ouvert.

### Mission Control

- Page de présentation des missions à venir.
- Explication du futur fonctionnement :
  - choix d’un agent ;
  - choix du contexte lu ;
  - choix du dossier de sortie ;
  - production de rapports ;
  - incidents automatiques ;
  - orchestration multi-agents.
- Redirection vers le Hangar pour utiliser les missions actuellement disponibles.

### Agent Designer

- Page séparée pour créer un agent : `/agents/new`.
- Page séparée pour modifier un agent : `/agents/:agentId/edit`.
- Formulaire structuré pour aider l’utilisateur à construire un agent cohérent.
- Prompt système éditable pour spécialiser l’agent.
- Preview en direct de l’agent.
- Validation des champs obligatoires.
- Génération automatique d’un identifiant technique à partir du nom lors de la création.
- Retour au Hangar après sauvegarde.

### Settings

- Page “à venir” propre et non fonctionnelle.
- Présentation des futurs réglages :
  - profils d’exécution ;
  - fournisseurs IA ;
  - sécurité locale ;
  - notifications ;
  - préférences du Project Data System.
- Suppression des anciens champs inutilisables.

### Stockage local

- Configuration des agents via `src/config/agents.json`.
- Sessions stockées localement avec SQLite via `better-sqlite3`.
- Données projet stockées dans le dossier utilisateur de l’application ou dans un dossier natif lié.
- Séparation entre données applicatives et fichiers projet.

## Architecture technique

```text
src/
├── backend/
│   ├── application/          # Conteneur applicatif
│   ├── domain/               # Entités métier
│   ├── infrastructure/       # Services SQLite, fichiers, système natif
│   ├── ipc/                  # Handlers IPC Electron
│   ├── services/             # Services applicatifs
│   ├── main.ts               # Process principal Electron
│   └── preload.ts            # Bridge sécurisé vers le renderer
├── frontend/
│   ├── components/           # Composants UI réutilisables
│   ├── pages/                # Pages principales
│   ├── services/             # Client IPC
│   ├── viewmodels/           # États applicatifs Zustand
│   └── styles.css            # Styles globaux
├── shared/
│   └── types.ts              # Types communs frontend/backend
└── config/
    └── agents.json           # Agents par défaut
```

## Technologies utilisées

- Electron
- React
- TypeScript
- Vite
- TailwindCSS
- Zustand
- SQLite avec `better-sqlite3`
- Electron Builder

## Installation

```bash
npm install
```

## Lancement en développement

```bash
npm run dev
```

Cette commande lance :

- le serveur Vite pour le frontend ;
- la compilation TypeScript backend en mode watch ;
- Electron en mode développement.

## Build

Compiler le frontend et le backend :

```bash
npm run build
```

Compiler uniquement le frontend :

```bash
npm run build:frontend
```

Compiler uniquement le backend :

```bash
npm run build:backend
```

## Génération de l’exécutable Windows

```bash
npm run dist:win
```

Le résultat est généré dans le dossier `release/` :

- `release/Cohorte-Setup-1.0.0.exe` : installeur Windows ;
- `release/win-unpacked/Cohorte.exe` : exécutable non packagé.

## Perspectives d’évolution

Les prochaines évolutions prévues sont :

- connecter de vrais fournisseurs IA ;
- remplacer la simulation de mission par une exécution réelle d’agents ;
- ajouter une orchestration multi-agents séquentielle ;
- gérer des permissions plus fines par dossier ;
- ajouter des missions planifiées ;
- enrichir les rapports générés automatiquement ;
- améliorer le suivi des incidents ;
- ajouter des notifications système ;
- ajouter une configuration utilisateur complète dans Settings ;
- renforcer les statistiques et l’historique du Mission Dashboard.

## Livrable

Le dépôt doit contenir :

- le code source complet ;
- ce fichier `README.md` ;
- les fichiers de configuration nécessaires ;
- les scripts de build ;
- l’exécutable ou l’installeur généré dans `release/` si demandé pour la soutenance.
