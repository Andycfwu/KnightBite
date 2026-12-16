"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatTotal } from "@/lib/nutrition";
import { KnightBiteBrand } from "@/components/layout/KnightBiteBrand";
import { DiningIcon } from "@/components/ui/DiningIcon";
import { PlateIcon } from "@/components/ui/PlateIcon";
import { usePlate } from "@/hooks/usePlate";

type NavigationProps = {
  active: "halls" | "profile" | "plate";
  children?: ReactNode;
  onPlate?: () => void;
};

export function Navigation({ active, children, onPlate }: NavigationProps) {
  const { totalItems, totals } = usePlate();
  const plateLabel = <><PlateIcon />My plate{totalItems > 0 && <b>{totalItems}</b>}</>;
  return <header className="livi-topbar">
    <KnightBiteBrand />
    {children}
    <nav className="main-nav" aria-label="Main navigation">
      <Link href="/" aria-current={active === "halls" ? "page" : undefined}><DiningIcon name="halls" />Halls</Link>
      {onPlate ? <button type="button" onClick={onPlate} aria-haspopup="dialog">{plateLabel}
        {totalItems > 0 && <span className="nav-calories">{formatTotal(totals, "calories", " kcal")}</span>}
      </button> : <Link href="/plate" aria-current={active === "plate" ? "page" : undefined}>{plateLabel}</Link>}
      <Link href="/profile" aria-current={active === "profile" ? "page" : undefined}><DiningIcon name="user" />Settings</Link>
    </nav>
  </header>;
}

export function AccountLayout({ active, children }: { active: "plate" | "profile"; children: ReactNode }) {
  return <div className="livi-page">
    <Navigation active={active} />
    <main className={active === "profile" ? "settings" : "plate-page"}>{children}</main>
  </div>;
}
