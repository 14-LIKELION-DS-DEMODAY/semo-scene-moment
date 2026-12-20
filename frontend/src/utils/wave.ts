/**
 * 파형(Wave) 관련 유틸
 */

/** 가장 높은 꼭짓점 높이(px). 서버의 waveHeight(0.2~1.0)를 곱해서 사용 */
export const WAVE_MAX_HEIGHT = 132;

/** "2026-10-11" → "10월 11일" */
export function formatKoreanDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${Number(month)}월 ${Number(day)}일`;
}

/**
 * 오름차순 x좌표들을 "순서는 유지하고, 서로 minGap 이상 떨어지도록" 최소한만 옮긴다.
 * - 시간 간격이 충분한 점은 거의 그대로, 몰려 있는 점들만 가운데를 기준으로 양옆으로 벌어진다.
 * - 모든 점은 [min, max] 안에 들어온다.
 * - 점이 너무 많아 minGap을 못 지키면 간격을 (max - min) / (n - 1)로 줄여서 균등 배치한다.
 *
 * 원리: x[i] - i * gap 을 "단조 증가"로 보정(PAVA, 평균으로 뭉치기)한 뒤 i * gap을 다시 더한다.
 */
export function spreadPositions(xs: number[], minGap: number, min: number, max: number): number[] {
  const n = xs.length;
  if (n === 0) return [];
  if (n === 1) return [Math.min(Math.max(xs[0], min), max)];

  const gap = Math.min(minGap, (max - min) / (n - 1));

  // 간격을 뺀 값이 오름차순(같아도 OK)이면 원래 값은 gap 이상 떨어져 있다
  const shifted = xs.map((x, i) => x - i * gap);

  // PAVA: 내림차순으로 깨진 구간을 평균으로 합친다
  const blocks: { sum: number; count: number }[] = [];
  for (const v of shifted) {
    blocks.push({ sum: v, count: 1 });
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1];
      const prev = blocks[blocks.length - 2];
      if (prev.sum / prev.count <= last.sum / last.count) break;
      prev.sum += last.sum;
      prev.count += last.count;
      blocks.pop();
    }
  }

  // 범위 안으로 자르기 (단조성은 유지된다)
  const lo = min;
  const hi = max - (n - 1) * gap;
  const result: number[] = [];
  for (const { sum, count } of blocks) {
    const mean = Math.min(Math.max(sum / count, lo), hi);
    for (let k = 0; k < count; k++) result.push(mean + result.length * gap);
  }
  return result;
}