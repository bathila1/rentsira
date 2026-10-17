import ListingForm from "../../ListingForm";

export default function NewListingPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h2 className="title-2">Add a vehicle</h2>
      <ListingForm id={null} />
    </div>
  );
}
