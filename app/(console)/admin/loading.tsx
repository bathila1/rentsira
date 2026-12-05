/** Shown the instant an admin page is opened, while its data loads. */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-5">
      <span className="skeleton h-9 w-48 rounded-xl" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => <span key={i} className="skeleton h-9 w-20 rounded-full" />)}
      </div>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="card flex items-center gap-4 p-4">
          <span className="skeleton h-16 w-24 shrink-0 rounded-xl" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="skeleton h-4 w-1/2 rounded-md" />
            <span className="skeleton h-3.5 w-1/3 rounded-md" />
          </span>
        </div>
      ))}
    </div>
  );
}
