import { ReactNode } from "react";
import { motion } from "framer-motion";

export interface NavOrbProps {
  icon: ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  className?: string;
  activeClassName?: string;
  connectorClassName?: string;
  center?: boolean;
}

function cx(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(" ");
}

export function NavOrb({
  icon,
  label,
  active,
  onClick,
  className,
  activeClassName,
  connectorClassName,
  center = false
}: NavOrbProps): JSX.Element {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      title={label}
      className={cx(
        "group relative flex items-center justify-center rounded-full border text-zinc-100 outline-none transition duration-200",
        "focus-visible:ring-2 focus-visible:ring-[#c12b4a]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]",
        center ? "h-[76px] w-[76px]" : "h-[58px] w-[58px]",
        active
          ? "border-[#c12b4a]/75 bg-[#8e1f35]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(193,43,74,0.18),0_0_30px_rgba(142,31,53,0.24)]"
          : "border-white/[0.08] bg-[#151922]/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.035),0_10px_24px_rgba(0,0,0,0.28)] hover:border-[#a67c52]/40 hover:bg-[#202631]",
        className,
        active && activeClassName
      )}
      animate={{ scale: active ? 1.08 : 1, y: active ? -4 : 0 }}
      whileHover={{ scale: center ? 1.08 : 1.1 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
      onClick={onClick}
    >
      <span className={cx("transition group-hover:brightness-125", center ? "text-2xl" : "text-xl")}>{icon}</span>

      <motion.span
        initial={false}
        animate={{ opacity: active ? 1 : 0 }}
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{ boxShadow: active ? "inset 0 0 20px rgba(193,43,74,0.24)" : "none" }}
      />

      {active ? (
        <motion.span
          layoutId="active-orb-connector"
          className={cx(
            "pointer-events-none absolute left-1/2 top-full mt-1 h-8 w-px -translate-x-1/2",
            "bg-gradient-to-b from-[#c89b68] via-[#c12b4a]/80 to-transparent",
            "shadow-[0_0_14px_rgba(193,43,74,0.6)]",
            connectorClassName
          )}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        />
      ) : null}

      <span
        className={cx(
          "pointer-events-none absolute top-full mt-11 rounded-md border border-white/[0.08] px-2 py-1 text-xs",
          "bg-[#09090b]/95 text-zinc-200 opacity-0 shadow-command transition-opacity duration-200",
          "group-hover:opacity-100"
        )}
      >
        {label}
      </span>
    </motion.button>
  );
}
