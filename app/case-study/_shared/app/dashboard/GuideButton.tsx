import { Info } from "lucide-react";

export function GuideButton({
  "aria-label": label,
  onClick,
}: {
  "aria-label": string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="material-control dashboard-round-icon-control dashboard-round-icon-control--arrival dashboard-info-control"
      aria-label={label}
      onClick={onClick}
    >
      <span className="dashboard-utility-arrival-visual">
        <Info aria-hidden="true" size={22} strokeWidth={1.8} />
      </span>
    </button>
  );
}
