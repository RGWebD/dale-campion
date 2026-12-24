import Link from "next/link";

export default function NotFound() {
  return (
    <div className="essay">
      <p className="kicker">Archive</p>
      <h1>Page not found</h1>
      <p className="lede">That path is not part of the archive.</p>
      <Link href="/" className="text-link">
        Return home
      </Link>
    </div>
  );
}
