"use client";

import { useLayoutEffect, useState } from "react";
import { UserHeader } from "../case-study/_shared/app/components/UserHeader";
import { Lumen } from "../case-study/GuideLamp";
import { Orbit } from "../case-study/Orbit";
import { team } from "../case-study/case";
import { useSupport } from "../case-study/useSupport";
import { useTour } from "../case-study/useTour";
import demo from "../case-study/study.module.css";
import styles from "./case-study.module.css";

export default function CarouselPreview() {
  const role = "Supervisor";
  const support = useSupport(role);
  const tour = useTour(role, support);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  // Keep the opening supervisor scene, including the example inbox request.
  useLayoutEffect(() => {
    if (!tour.exploring) {
      support.seed();
      tour.takeOver();
    }
  }, [support, tour]);

  return (
    <div className={styles.carousel} data-carousel role="img"
      aria-label="Iris B — BCBA views ReVa’s team in AutConnect. Alex, Lev, Uma, Kit, Nia and Iris surround ReVa. The plus beside Iris opens documentation in the demo.">
      <div className={demo.root} data-demo inert aria-hidden="true">
        <div className={demo.frame}>
          <div className={demo.header}>
            <UserHeader displayName={team[role].name} role={role}
              logo={<button type="button" className="back-link dashboard-client-list-control">Client List</button>} />
          </div>
          <div className={styles.light}><Lumen /></div>
          <div className={demo.canvas} ref={setContainer}>
            <div className={`dashboard-shared-shell ${demo.dashboard}`}>
              {container && tour.exploring && <Orbit tour={tour} container={container} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
