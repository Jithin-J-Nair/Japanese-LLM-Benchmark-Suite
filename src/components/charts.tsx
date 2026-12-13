"use client";

/**
 * Recharts wrappers used by the dashboard and the run report page.
 * All data is pre-aggregated server-side; these components are pure view.
 * Pinned to Recharts 2.x — 3.x left empty wrappers in this Next/React 19 shell.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { taskShort, translate, type Language } from "@/i18n";
import { useLanguage } from "@/context/LanguageContext";

const AXIS = { fontSize: 11, fill: "#6f706b" } as const;
const GRID = "#d8d9d3";
const INK2 = "#3d3e3a";
const FAINT = "#9a9b96";

/** Resolve the axis label: datum's `taskJa` may be a task id (keigo_rewrite)
 *  or an already-localized string; ids are localized from context. */
function useAxisLabels<T extends { taskJa: string }>(data: T[], lang: Language): (T & { __label: string })[] {
  return data.map((d) => ({
    ...d,
    __label: d.taskJa.includes("_") ? taskShort(lang, d.taskJa) : d.taskJa,
  }));
}

export interface RadarDatum {
  taskJa: string;
  [modelName: string]: string | number;
}

export function ModelRadar({
  data,
  series,
  height = 300,
  lang,
}: {
  data: RadarDatum[];
  series: { key: string; color: string }[];
  height?: number;
  lang?: Language;
}) {
  const { language } = useLanguage();
  const active = lang ?? language;
  const points = translate(active, "chart_points_suffix");
  const rows = useAxisLabels(data, active);
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={rows} outerRadius="74%">
          <PolarGrid stroke={GRID} />
          <PolarAngleAxis dataKey="__label" tick={{ fontSize: 11, fill: INK2, fontWeight: 600 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#6f706b" }} axisLine={false} />
          {series.map((s) => (
            <Radar
              key={s.key}
              name={s.key}
              dataKey={s.key}
              stroke={s.color}
              fill={s.color}
              fillOpacity={0.12}
              strokeWidth={1.8}
              dot={{ r: 2.2, strokeWidth: 0, fill: s.color }}
            />
          ))}
          <Legend wrapperStyle={{ fontSize: 11 }} iconSize={9} />
          <Tooltip
            formatter={(v) => [`${String(v)}${points}`]}
            contentStyle={{ fontSize: 12, borderRadius: 6, border: `1px solid ${GRID}` }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface TaskBarDatum {
  taskJa: string;
  [modelName: string]: string | number;
}

export function TaskBars({
  data,
  series,
  height = 280,
  lang,
}: {
  data: TaskBarDatum[];
  series: { key: string; color: string }[];
  height?: number;
  lang?: Language;
}) {
  const { language } = useLanguage();
  const active = lang ?? language;
  const points = translate(active, "chart_points_suffix");
  const rows = useAxisLabels(data, active);
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} barCategoryGap="22%" barGap={1.5}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="__label" tick={{ fontSize: 11.5, fill: INK2, fontWeight: 700 }} axisLine={{ stroke: GRID }} tickLine={false} />
          <YAxis domain={[0, 100]} tick={AXIS} axisLine={false} tickLine={false} width={30} />
          <Tooltip
            formatter={(v) => [`${String(v)}${points}`]}
            cursor={{ fill: "rgba(18,21,28,0.04)" }}
            contentStyle={{ fontSize: 12, borderRadius: 6, border: `1px solid ${GRID}` }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} iconSize={9} />
          {series.map((s) => (
            <Bar key={s.key} name={s.key} dataKey={s.key} fill={s.color} radius={[3, 3, 0, 0]} maxBarSize={18} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface ScatterDatum {
  name: string;
  latencyMs: number;
  score: number;
  cost: number;
  color: string;
  type: string;
}

export function QualityLatencyScatter({
  data,
  height = 300,
  lang,
}: {
  data: ScatterDatum[];
  height?: number;
  lang?: Language;
}) {
  const { language } = useLanguage();
  const activeLang = lang ?? language;
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 18, bottom: 6, left: -12 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis
            type="number"
            dataKey="latencyMs"
            name={translate(activeLang, "chart_latency_name")}
            unit="ms"
            tick={AXIS}
            axisLine={{ stroke: GRID }}
            tickLine={false}
          />
          <YAxis
            type="number"
            dataKey="score"
            name={translate(activeLang, "chart_score_name")}
            domain={[40, 100]}
            tick={AXIS}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as ScatterDatum;
              return (
                <div className="rounded-[4px] border border-line bg-card px-3 py-2 text-[11.5px] shadow-md">
                  <div className="font-bold" style={{ color: d.color }}>{d.name}</div>
                  <div className="text-mute">
                    {translate(activeLang, "chart_tooltip", {
                      score: d.score,
                      latency: d.latencyMs,
                      type: d.type,
                      cost: d.cost > 0 ? ` · $${d.cost.toFixed(4)}` : "",
                    })}
                  </div>
                </div>
              );
            }}
          />
          <Scatter data={data}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} fillOpacity={0.85} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface LatencyLineDatum {
  sample: string;
  [modelName: string]: string | number;
}
