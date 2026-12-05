/**
 * Shown the instant a dashboard tab is tapped (the greeting and tabs above
 * stay put), while the page's own data loads.
 */
export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card flex flex-col gap-2 p-4">
            <span className="skeleton h-7 w-10 rounded-lg" />
            <span className="skeleton h-3.5 w-16 rounded-md" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card flex items-center gap-3 p-3">
            <span className="skeleton size-20 shrink-0 rounded-2xl" />
            <span className="flex flex-1 flex-col gap-2">
              <span className="skeleton h-4 w-3/5 rounded-md" />
              <span className="skeleton h-3.5 w-2/5 rounded-md" />
              <span className="skeleton h-3.5 w-1/4 rounded-md" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
