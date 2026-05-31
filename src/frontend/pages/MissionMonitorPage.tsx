import { PageHeader } from "../components/ui/CommandPrimitives";

const UPCOMING_FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 3l2.4 4.9L20 10l-4 3.9.95 5.6L12 17.1 7.05 19.5 8 13.9 4 10l5.6-2.1L12 3Z" />
      </svg>
    ),
    title: "Créer une Mission",
    description:
      "Assignez un agent, définissez le contexte qu'il doit lire (Context/, Knowledge/) et la destination de ses sorties (Reports/, Deliverables/)."
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M4 6.5h6l2 2h8v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" />
        <path d="M8 13h8M8 16h5" />
      </svg>
    ),
    title: "Contexte granulaire",
    description:
      "L'agent ne voit que ce qu'il doit voir : cochez les dossiers à lui exposer. Fini les agents qui lisent l'intégralité du projet."
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
      </svg>
    ),
    title: "Orchestration multi-agents",
    description:
      "Chaînez plusieurs agents en séquence. Le rapport d'un premier agent devient le contexte du suivant, automatiquement."
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" />
        <path d="M14 2v6h6M9 15h6M9 18h4" />
      </svg>
    ),
    title: "Incidents automatiques",
    description:
      "Si un agent échoue, Cohorte crée automatiquement un fichier INC-XXXXX.md dans Incidents/ avec la cause, les tentatives et les actions recommandées."
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M9 4v5" />
      </svg>
    ),
    title: "Rapport automatique",
    description:
      "Chaque mission produit un rapport daté dans Reports/daily/ ou Reports/investigations/ selon son type."
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
    title: "Missions récurrentes",
    description:
      "Planifiez des missions automatiques : audit quotidien, revue hebdomadaire, vérification continue de la qualité du code."
  }
];

export function MissionMonitorPage(): JSX.Element {
  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Bientôt disponible"
        title="Mission Control"
        description="L'orchestration intelligente des agents à travers le Project Data System."
      />

      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[#0f1115] via-[#13161b] to-[#0f1115] p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(142,31,53,0.12),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(166,124,82,0.07),transparent_50%)]" />

        <div className="relative mx-auto max-w-xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8e1f35]/30 bg-[#8e1f35]/10 px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent-primary)] animate-pulse" />
            <span className="text-xs font-medium text-rose-200">En développement</span>
          </div>

          <h3 className="mb-3 text-2xl font-semibold tracking-tight text-zinc-50">
            Le Projet devient le centre de tout
          </h3>
          <p className="mb-6 text-sm leading-6 text-[color:var(--text-secondary)]">
            Au lieu de lancer des agents individuellement depuis le Hangar, Mission Control vous permet de
            définir une <strong className="text-zinc-200">mission</strong> : quel agent, quel contexte il lit,
            où il dépose ses résultats. Les agents collaborent à travers les dossiers du Project Data System.
          </p>

          <div className="inline-block rounded-xl border border-white/[0.06] bg-[#09090b]/80 px-6 py-4 text-left font-mono text-xs leading-7 text-zinc-400">
            <p><span className="text-[color:var(--accent-gold-soft)]">Mission</span> <span className="text-zinc-200">: Corriger les erreurs TypeScript</span></p>
            <p className="pl-4">Agent&nbsp;&nbsp;&nbsp;&nbsp;: <span className="text-sky-300">Backend Developer</span></p>
            <p className="pl-4">Lire&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: <span className="text-blue-300">Context/</span> · <span className="text-rose-300">Bugs/</span></p>
            <p className="pl-4">Écrire&nbsp;&nbsp;&nbsp;: <span className="text-emerald-300">Reports/</span> · <span className="text-emerald-300">Incidents/</span></p>
          </div>
        </div>
      </div>

      {/* Feature grid */}
      <div>
        <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-[color:var(--text-muted)]">
          Ce qui arrive
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {UPCOMING_FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="rounded-xl border border-white/[0.05] bg-[#0f1115]/80 p-4 hover:border-white/[0.09] transition"
            >
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-[color:var(--accent-gold-soft)]">
                {feat.icon}
              </div>
              <h4 className="mb-1.5 text-sm font-semibold text-zinc-100">{feat.title}</h4>
              <p className="text-xs leading-5 text-[color:var(--text-secondary)]">{feat.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA to hangar */}
      <div className="rounded-xl border border-white/[0.05] bg-[#0f1115]/60 p-5 text-center">
        <p className="mb-3 text-sm text-[color:var(--text-secondary)]">
          En attendant, lancez vos agents directement depuis le Hangar.
        </p>
        <a
          href="#/agents"
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-sm text-zinc-200 hover:bg-white/[0.07] transition"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M9 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6 2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
            <path d="M3 19a6 6 0 0 1 12 0M13 19a4.5 4.5 0 0 1 8 0" />
          </svg>
          Aller au Hangar
        </a>
      </div>
    </section>
  );
}
