import Icon from "./Icon";
import { CATEGORIES, DISTRICTS } from "@/lib/catalog";

/**
 * The hero search. A plain GET form to /search, so it works before any
 * JavaScript loads and the result URL can be shared.
 */
export default function SearchPanel({
  category = "",
  district = "",
}: {
  category?: string;
  district?: string;
}) {
  return (
    <form
      action="/search"
      method="get"
      role="search"
      className="card flex flex-col gap-1 p-2 sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-2"
      style={{ boxShadow: "var(--shadow-float)" }}
    >
      <Field icon="car" label="What">
        <select name="category" defaultValue={category} className="w-full cursor-pointer appearance-none bg-transparent text-[17px] font-semibold text-ink outline-none">
          <option value="">Any vehicle</option>
          {CATEGORIES.filter((c) => c.slug !== "vehicle-rent").map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.plural}
            </option>
          ))}
        </select>
      </Field>

      <span aria-hidden="true" className="mx-4 h-px bg-line sm:mx-0 sm:h-9 sm:w-px" />

      <Field icon="pin" label="Where">
        <select name="district" defaultValue={district} className="w-full cursor-pointer appearance-none bg-transparent text-[17px] font-semibold text-ink outline-none">
          <option value="">All of Sri Lanka</option>
          {DISTRICTS.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
      </Field>

      <button type="submit" className="btn btn-primary mt-1 h-13 sm:mt-0 sm:ml-2 sm:h-14 sm:px-8">
        <Icon name="search" size={18} stroke={2.4} />
        Search
      </button>
    </form>
  );
}

function Field({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-1 cursor-pointer items-center gap-3.5 rounded-[20px] px-4 py-3 transition hover:bg-sunken sm:rounded-full sm:px-6">
      <Icon name={icon} size={22} stroke={1.9} className="shrink-0 text-accent" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[12px] font-medium text-ink-2">{label}</span>
        {children}
      </span>
      <Icon name="chevronDown" size={14} stroke={2.2} className="shrink-0 text-ink-2" />
    </label>
  );
}
