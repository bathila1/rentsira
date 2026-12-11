import Icon from "./Icon";

/**
 * Paid-placement mark on a card photo: a gold coin with a crown (Featured) or
 * a lightning bolt (Boosted). No words on the card; screen readers and the
 * hover tooltip still say which one it is.
 */
export default function BoostBadge({ featured, small = false, className = "" }: { featured: boolean; small?: boolean; className?: string }) {
  const label = featured ? "Featured" : "Boosted";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`boost-badge absolute z-[2] justify-center ${small ? "size-7" : "size-9"} ${className}`}
    >
      <Icon name={featured ? "crown" : "bolt"} size={small ? 15 : 18} stroke={2} />
    </span>
  );
}
