/**
 * Animated SVG Health Ring
 */
export default function HealthRing({ score, size = 64, strokeWidth = 5 }) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  let color = '#22d989'; // healthy
  if (score < 50) color = '#ff4757'; // critical
  else if (score < 75) color = '#f5a623'; // warning

  return (
    <div className="health-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />
        {/* Score arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s' }}
        />
      </svg>
      <span className="health-ring-value" style={{ color, fontSize: size * 0.22 }}>
        {Math.round(score)}%
      </span>
    </div>
  );
}
