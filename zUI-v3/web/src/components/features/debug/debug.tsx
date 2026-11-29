import { useState, type FC } from "react";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import { t, useLocale } from "@src/utils/i18n";
import "./debug.scss";

interface DebugStats {
  enabled: boolean;
  menu?: string;
  build?: { menu?: string; ms: number; items: number; sent: boolean };
  messages_per_second?: number;
  events_per_second?: number;
  builds_per_second?: number;
  locale?: string;
  memory_kb?: number;
}

const Debug: FC = () => {
  useLocale();
  const [stats, setStats] = useState<DebugStats>({ enabled: false });
  useNuiEvent<DebugStats>("zUIv3:webapp:debug:stats", setStats);

  if (!stats.enabled) return null;

  const rows: Array<[string, string]> = [
    [t("debug.menu"), stats.menu?.replace(/^zUI\.(Sub)?MenuIdentifier@/, "") ?? "—"],
    [
      t("debug.build"),
      stats.build ? `${stats.build.ms} ms · ${stats.build.items} ${t("debug.items")}` : "—",
    ],
    [t("debug.builds"), `${stats.builds_per_second ?? 0}/s`],
    [t("debug.messages"), `${stats.messages_per_second ?? 0}/s`],
    [t("debug.events"), `${stats.events_per_second ?? 0}/s`],
    [t("debug.memory"), `${((stats.memory_kb ?? 0) / 1024).toFixed(1)} MB`],
    [t("debug.locale"), stats.locale ?? "—"],
  ];

  return (
    <aside className="zui_debug" aria-live="polite">
      <header>zUI debug</header>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
};

export default Debug;
