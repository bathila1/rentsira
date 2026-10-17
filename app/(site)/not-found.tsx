import Link from "next/link";
import SearchPanel from "@/components/site/SearchPanel";

export default function NotFound() {
  return (
    <section className="wrap flex flex-col items-start gap-5 pt-20 pb-10 sm:pt-28">
      <p className="eyebrow">404</p>
      <h1 className="display">This road’s closed.</h1>
      <p className="lede max-w-lg">
        The page you’re after doesn’t exist or the listing was removed. Try a
        search instead.
      </p>
      <div className="mt-4 w-full">
        <SearchPanel />
      </div>
      <Link href="/" className="btn btn-quiet mt-2">Back to home</Link>
    </section>
  );
}
