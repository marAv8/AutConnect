import type { ReactNode } from "react";
import { formatBadgeRole } from "@/app/libs/roles";

export function UserHeader({
  displayName,
  role,
  logo,
  children,
}: {
  displayName: string;
  role: string;
  logo: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="app-user-header">
      <div className="app-user-header-row">
        {logo}

        <div className="app-user-header-identity">
          <div className="app-user-header-title">
            {displayName} — {formatBadgeRole(role)}
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}
