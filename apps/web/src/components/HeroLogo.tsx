/** Animated glass logo tile — runs automatically: heartbeat cross, live scrolling ECG line, light sweep.
 *  Performance: only transform/opacity are animated (GPU-composited, no repaints). */
const BEAT = "h30 l5 -10 l5 22 l6 -30 l6 34 l5 -16 h23"; // one heartbeat segment, 80 units wide

export function HeroLogo() {
  const strip = `M0 20 ${BEAT} ${BEAT} ${BEAT} ${BEAT} ${BEAT} ${BEAT} ${BEAT} ${BEAT}`;
  return (
    <div className="hero-plate-wrap">
      <div className="hero-plate">
        <span className="plate-glow" />
        <span className="plate-shine" />
        <div className="plate-cross" />
        <div className="plate-monitor" aria-hidden="true">
          <svg viewBox="0 0 640 40" preserveAspectRatio="none">
            <path className="ecg-glow" d={strip} />
            <path className="ecg-line" d={strip} />
          </svg>
        </div>
        <span className="plate-label">MED RELIEF</span>
      </div>
    </div>
  );
}
