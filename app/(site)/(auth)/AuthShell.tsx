export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="wrap flex justify-center pt-10 pb-6 sm:pt-16">
      <div className="w-full max-w-md">
        <div className="mb-7 flex flex-col gap-2 text-center">
          <h1 className="title-1">{title}</h1>
          <p className="text-[16px] text-ink-2">{subtitle}</p>
        </div>
        <div className="card p-6 sm:p-8">{children}</div>
      </div>
    </section>
  );
}
