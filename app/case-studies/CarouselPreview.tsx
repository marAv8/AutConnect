"use client";

import { useLayoutEffect } from "react";
import { AppFrame } from "../case-study/DemoExperience";
import { useSupport } from "../case-study/useSupport";
import { useTour } from "../case-study/useTour";
import demo from "../case-study/study.module.css";
import styles from "./case-study.module.css";

export default function CarouselPreview() {
  const role = "Supervisor";
  const support = useSupport(role);
  const tour = useTour(role, support);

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
      <div className={`${demo.root} ${demo.demo}`} data-demo inert aria-hidden="true">
        {tour.exploring && <AppFrame tour={tour} presentation />}
      </div>
    </div>
  );
}
