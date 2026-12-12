// Synthetic five-feature observations. Group labels are known from generation.
const centers = [
  [-2.0, -.42, .28],
  [-.12, 1.13, -.35],
  [2.0, -.48, .14],
];

function dot(a: number[], b: number[]) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

function normalize(vector: number[]) {
  const length = Math.sqrt(dot(vector, vector));
  return vector.map(value => value / length);
}

function perpendicular(vector: number[], axes: number[][]) {
  for (const axis of axes) {
    const projection = dot(vector, axis);
    vector = vector.map((value, index) => value - projection * axis[index]);
  }
  return vector;
}

function gaussian(index: number, feature: number) {
  const sample = (salt: number) => {
    const value = Math.sin((index + 1) * 17.31 + salt * 71.9) * 43758.5453;
    return value - Math.floor(value);
  };
  return Math.sqrt(-2 * Math.log(Math.max(sample(feature * 2 + 1), 1e-8))) *
    Math.cos(2 * Math.PI * sample(feature * 2 + 2));
}

export function principalScores(data: number[][]) {
  const size = data[0].length;
  const mean = data[0].map((_, index) => data.reduce((sum, row) => sum + row[index], 0) / data.length);
  const centered = data.map(row => row.map((value, index) => value - mean[index]));
  const covariance = mean.map((_, i) => mean.map((_, j) =>
    centered.reduce((sum, row) => sum + row[i] * row[j], 0) / (centered.length - 1)));

  // Power iteration on the covariance matrix, orthogonalized against earlier components.
  const axes: number[][] = [];
  for (let component = 0; component < Math.min(size, 3); component++) {
    let axis = normalize(perpendicular(mean.map((_, index) => Math.cos((index + 1) * (component + 1))), axes));
    for (let step = 0; step < 100; step++) {
      axis = normalize(perpendicular(covariance.map(row => dot(row, axis)), axes));
    }
    const dominant = axis.reduce((best, value) => Math.abs(value) > Math.abs(best) ? value : best, 0);
    axes.push(dominant < 0 ? axis.map(value => -value) : axis);
  }
  return centered.map(row => axes.map(axis => dot(row, axis)));
}

export function beyondDimensionsData(count: number) {
  const features = Array.from({ length: count }, (_, index) => {
    const [x, y, z] = centers[index % centers.length];
    const a = x + gaussian(index, 0) * .32;
    const b = y + gaussian(index, 1) * .25;
    const c = z + gaussian(index, 2) * .65;
    const d = gaussian(index, 3) * .29;
    const e = gaussian(index, 4) * .16;
    return [a + .3*b, -.48*a + b + .27*c, .74*a - .18*b + .81*c + d,
      .3*a + .68*b - .62*c + e, -.62*a + .36*b + .36*c + .33*d + e];
  });
  // Build the fit once at the desktop sample size. Mobile renders a subset of the same data.
  return principalScores(features).map(([x, y, z], index) => ({ x, y, z, group: index % centers.length }));
}
