import { ENVIRONMENTS, REGIONS, tenantKey } from "../config";

type Props = {
  selected: Set<string>;
  disabledRegions: string[];
  onChange: (next: Set<string>) => void;
};

type Preset = { label: string; pick: (env: string, region: string) => boolean };

const PRESETS: Preset[] = [
  { label: "All", pick: () => true },
  { label: "All preprod", pick: (env) => env === "preprod" },
  { label: "All non-prod", pick: (env) => env !== "prod" },
  { label: "Prod only", pick: (env) => env === "prod" },
  { label: "None", pick: () => false },
];

export function TenantGrid({ selected, disabledRegions, onChange }: Props) {
  const isDisabled = (region: string) => disabledRegions.includes(region);

  const toggle = (key: string) => {
    const next = new Set(selected);
    next.has(key) ? next.delete(key) : next.add(key);
    onChange(next);
  };

  const apply = (preset: Preset) => {
    const next = new Set<string>();
    for (const env of ENVIRONMENTS)
      for (const region of REGIONS)
        if (!isDisabled(region) && preset.pick(env, region)) next.add(tenantKey(env, region));
    onChange(next);
  };

  const toggleRow = (env: string) => {
    const keys = REGIONS.filter((r) => !isDisabled(r)).map((r) => tenantKey(env, r));
    const all = keys.every((k) => selected.has(k));
    const next = new Set(selected);
    keys.forEach((k) => (all ? next.delete(k) : next.add(k)));
    onChange(next);
  };

  const toggleColumn = (region: string) => {
    if (isDisabled(region)) return;
    const keys = ENVIRONMENTS.map((e) => tenantKey(e, region));
    const all = keys.every((k) => selected.has(k));
    const next = new Set(selected);
    keys.forEach((k) => (all ? next.delete(k) : next.add(k)));
    onChange(next);
  };

  return (
    <div>
      <div className="presets" role="group" aria-label="Quick selections">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" className="chip" onClick={() => apply(p)}>
            {p.label}
          </button>
        ))}
      </div>

      <table className="grid">
        <thead>
          <tr>
            <th />
            {REGIONS.map((r) => (
              <th key={r}>
                <button
                  type="button"
                  className="link"
                  disabled={isDisabled(r)}
                  onClick={() => toggleColumn(r)}
                  title={isDisabled(r) ? "Not supported for this change" : `Toggle ${r}`}
                >
                  {r}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ENVIRONMENTS.map((env) => (
            <tr key={env}>
              <th scope="row">
                <button type="button" className="link" onClick={() => toggleRow(env)}>
                  {env}
                </button>
              </th>
              {REGIONS.map((region) => {
                const key = tenantKey(env, region);
                const off = isDisabled(region);
                return (
                  <td key={key} className={off ? "cell cell--off" : "cell"}>
                    <input
                      type="checkbox"
                      aria-label={key}
                      disabled={off}
                      checked={selected.has(key)}
                      onChange={() => toggle(key)}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
