export const R_OUT = 87;
export const R_INDICATOR = 92.5;
export const R_PLATE = 97.5;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const point = (r: number, deg: number) => {
  const a = toRad(deg);
  return `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
};

export interface RingMetrics {
  count: number;
  step: number;
  rIn: number;
  rCenter: number;
  rMid: number;
}

export const getRingMetrics = (count: number, innerRatio: number, gap: number): RingMetrics => {
  const ratio = Math.min(0.7, Math.max(0.25, innerRatio || 0.42));
  const rIn = R_OUT * ratio;
  return {
    count,
    step: count > 0 ? 360 / count : 360,
    rIn,
    rCenter: Math.max(10, rIn - Math.max(1.5, gap) - 2.5),
    rMid: (R_OUT + rIn) / 2,
  };
};

export const segmentAngle = (metrics: RingMetrics, index: number) => -90 + index * metrics.step;

export const segmentPath = (metrics: RingMetrics, index: number, gap: number, corner: number) => {
  const c = Math.max(0, corner) / 2;
  const ro = R_OUT - c;
  const ri = metrics.rIn + c;

  if (metrics.count <= 1) {
    return `M ${ro} 0 A ${ro} ${ro} 0 1 1 ${-ro} 0 A ${ro} ${ro} 0 1 1 ${ro} 0 Z M ${ri} 0 A ${ri} ${ri} 0 1 0 ${-ri} 0 A ${ri} ${ri} 0 1 0 ${ri} 0 Z`;
  }

  const center = segmentAngle(metrics, index);
  const half = metrics.step / 2;
  const pad = Math.max(0, gap) / 2 + c;
  const maxPad = half * 0.9;
  const dOut = Math.min(maxPad, (pad / ro) * (180 / Math.PI));
  const dIn = Math.min(maxPad, (pad / ri) * (180 / Math.PI));
  const outStart = center - half + dOut;
  const outEnd = center + half - dOut;
  const inStart = center - half + dIn;
  const inEnd = center + half - dIn;
  const largeOut = outEnd - outStart > 180 ? 1 : 0;
  const largeIn = inEnd - inStart > 180 ? 1 : 0;

  return [
    `M ${point(ro, outStart)}`,
    `A ${ro} ${ro} 0 ${largeOut} 1 ${point(ro, outEnd)}`,
    `L ${point(ri, inEnd)}`,
    `A ${ri} ${ri} 0 ${largeIn} 0 ${point(ri, inStart)}`,
    "Z",
  ].join(" ");
};

export const indicatorPath = (metrics: RingMetrics, gap: number) => {
  const span = metrics.count <= 1 ? 359.9 : metrics.step - ((Math.max(gap, 1) + 4) / R_INDICATOR) * (180 / Math.PI);
  const half = Math.max(4, span) / 2;
  const large = half * 2 > 180 ? 1 : 0;
  return `M ${point(R_INDICATOR, -90 - half)} A ${R_INDICATOR} ${R_INDICATOR} 0 ${large} 1 ${point(R_INDICATOR, -90 + half)}`;
};

export const indexFromVector = (metrics: RingMetrics, dx: number, dy: number) => {
  if (metrics.count <= 0) return null;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const normalized = (((deg + 90 + metrics.step / 2) % 360) + 360) % 360;
  return Math.floor(normalized / metrics.step) % metrics.count;
};

export const contentPosition = (metrics: RingMetrics, index: number) => {
  const a = toRad(segmentAngle(metrics, index));
  return { left: 50 + (metrics.rMid * Math.cos(a)) / 2, top: 50 + (metrics.rMid * Math.sin(a)) / 2 };
};
