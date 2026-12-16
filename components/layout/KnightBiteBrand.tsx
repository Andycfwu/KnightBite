import Link from "next/link";

export function KnightBiteBrand() {
  return <Link href="/" className="livi-brand" aria-label="KnightBite home">
    <span className="livi-brandMark" aria-hidden="true" />
    <span className="livi-wordmark">KnightBite</span>
  </Link>;
}
