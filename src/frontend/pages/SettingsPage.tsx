import { PageHeader } from "../components/ui/CommandPrimitives";

const UPCOMING_SETTINGS = [
  {
    title: "Profils d'exécution",
    description:
      "Choisir comment les agents travaillent : simulation locale, mission assistée, ou exécution connectée quand les intégrations seront prêtes."
  },
  {
    title: "Fournisseurs IA",
    description:
      "Centraliser les modèles disponibles, leurs rôles, leurs limites et le fournisseur utilisé par chaque agent."
  },
  {
    title: "Sécurité locale",
    description:
      "Gérer les accès sensibles depuis un espace clair : clés, permissions, stockage local et visibilité des agents."
  },
  {
    title: "Notifications",
    description:
      "Configurer les alertes importantes : mission terminée, agent bloqué, incident créé ou dossier Project Data modifié."
  },
  {
    title: "Project Data System",
    description:
      "Définir les préférences du dossier projet : sauvegardes, dossiers par défaut, nettoyage et modèles de structure."
  }
];

const SETTINGS_FLOW = [
  "Brancher un fournisseur IA",
  "Choisir les permissions des agents",
  "Définir les notifications",
  "Sauvegarder un profil de runtime"
];

export function SettingsPage(): JSX.Element {
  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Bientôt disponible"
        title="Settings"
        description="Le futur centre de configuration de Cohorte : fournisseurs, sécurité, runtime, notifications et préférences du Project Data System."
      />

      <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#0f1115] via-[#13161b] to-[#0f1115] p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(142,31,53,0.12),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_80%,rgba(166,124,82,0.07),transparent_50%)]" />

        <div className="relative mx-auto max-w-2xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8e1f35]/30 bg-[#8e1f35]/10 px-3 py-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--accent-primary)]" />
            <span className="text-xs font-medium text-rose-200">En développement</span>
          </div>

          <h3 className="mb-3 text-2xl font-semibold tracking-tight text-zinc-50">
            Un vrai panneau de contrôle, pas un formulaire cassé
          </h3>
          <p className="mb-6 text-sm leading-6 text-[color:var(--text-secondary)]">
            Cette page servira à préparer l'environnement de travail de Cohorte avant de lancer des agents :
            choisir les intégrations, cadrer les droits, régler les notifications et garder les paramètres du
            Project Data System au même endroit.
          </p>

          <div className="inline-block rounded-xl border border-white/[0.06] bg-[#09090b]/80 px-6 py-4 text-left font-mono text-xs leading-7 text-zinc-400">
            {SETTINGS_FLOW.map((item, index) => (
              <p key={item}>
                <span className="text-[color:var(--accent-gold-soft)]">{String(index + 1).padStart(2, "0")}</span>
                <span className="pl-3 text-zinc-200">{item}</span>
              </p>
            ))}
          </div>
        </div>
      </div>

      <div>
        <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-[color:var(--text-muted)]">
          Ce qui sera configurable
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {UPCOMING_SETTINGS.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-white/[0.05] bg-[#0f1115]/80 p-4 transition hover:border-white/[0.09]"
            >
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-[color:var(--accent-gold-soft)]">
                <SettingsIcon />
              </div>
              <h4 className="mb-1.5 text-sm font-semibold text-zinc-100">{item.title}</h4>
              <p className="text-xs leading-5 text-[color:var(--text-secondary)]">{item.description}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.05] bg-[#0f1115]/60 p-5 text-center">
        <p className="text-sm text-[color:var(--text-secondary)]">
          Les anciens champs de configuration ont été retirés pour éviter les options inutilisables. Pour l'instant,
          Cohorte garde ses réglages opérationnels directement dans le code et le Project Data System.
        </p>
      </div>
    </section>
  );
}

function SettingsIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </svg>
  );
}
