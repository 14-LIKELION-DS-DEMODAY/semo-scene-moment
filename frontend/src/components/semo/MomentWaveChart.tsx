import { useEffect, useRef } from 'react';
import type { WaveMoment } from '../../api/moment';
import { WAVE_MAX_HEIGHT, spreadPositions } from '../../utils/wave';

/**
 * 순간 파형 차트 (피그마: 370 x 351, radius 18, border #DFE9EE, bg #FAFCFD)
 * - 서버가 준 waveHeight만큼 높이가 다른 꼭짓점을 부드러운 곡선으로 연결
 * - 모든 꼭짓점 아래에 점선, 맨 아래에 바닥선, 라벨은 전부 #346E90
 * - 꼭짓점 또는 라벨을 누르면 onSelect(momentId) 호출
 *
 * 곡선 원리: 인접한 두 점 사이를 3차 베지어(C)로 잇되 제어점 y를 각 끝점과 같게 두어
 * 모든 꼭짓점/골짜기에서 접선이 수평 → 부드러운 파도. 골짜기는 바닥까지 내려가지 않고
 * 양옆 꼭짓점 중 낮은 쪽의 일부 높이에 머물러 피그마처럼 이어지는 형태가 됩니다.
 *
 * 겹침 방지 + 가로 스크롤:
 * - 시간 비율로 구한 x좌표를 spreadPositions로 보정해 꼭짓점 사이 최소 간격(PEAK_MIN_GAP)을 보장한다.
 *   (몇 분 차이 나는 순간끼리 라벨이 겹치거나 곡선이 꺾이는 것 방지)
 * - Moment가 많아 카드(370)에 다 안 들어가면 차트 폭을 늘리고 카드 안에서 가로 스크롤한다. (기능명세서: 타임라인 가로 스크롤)
 * - 선택된 Moment는 자동으로 카드 가운데로 스크롤된다.
 * (moments는 시간순으로 정렬돼서 들어온다고 가정)
 */
interface MomentWaveChartProps {
  moments: WaveMoment[];
  selectedId: string;
  onSelect: (id: string) => void;
}

// 피그마 기준 색상
const WAVE_COLOR = '#346E90';
const GUIDE_COLOR = '#C9DFEA'; // 점선
const BASELINE_COLOR = '#DFE9EE'; // 바닥선

// SVG 좌표계: 높이는 고정, 폭은 기본 370 (Moment가 많으면 늘어남). 카드 크기에 맞춰 비율 그대로 축소
const WIDTH = 370;
const HEIGHT = 351;
const BASE_Y = 256; // 바닥선 y좌표 (피그마 기준)

// 시간 비율 배치 구간: 가장 이른 시간 ~ 가장 늦은 시간 (피그마 12:00=91, 17:00=288)
// 차트가 넓어지면 오른쪽 여백(WIDTH - PEAK_X_MAX)만 유지하고 그만큼 구간을 늘린다
const PEAK_X_MIN = 91;
const PEAK_X_MAX = 288;

// 겹침 방지: 라벨("Moment 10" 정도)이 안 겹치는 꼭짓점 최소 간격, 좌우 끝 여백
const PEAK_MIN_GAP = 84;
const PEAK_SIDE_PADDING = 40;

/** "14:00" → 분 단위 숫자 */
const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const VALLEY_RATIO = 0.35; // 골짜기 높이 = 인접 꼭짓점 중 낮은 쪽 × 0.35

// 봉우리가 1개뿐일 때 바깥 꼬리: 카드 끝 높이 = 꼭짓점 × 0.2, 정점에서 절반 높이까지의 가로 거리 기준값
const SINGLE_SIDE_RATIO = 0.2;
const SINGLE_SIDE_DISTANCE = 90;

type Point = { x: number; y: number };

/**
 * 맨 끝 봉우리에서 카드 끝점까지의 3차 베지어 제어점.
 * - near: 정점 쪽 제어점. 정점에서 half/2 만큼 떨어뜨려 안쪽 S자 곡선과 같은 모양으로 시작
 * - far: 끝점 쪽 제어점. 정점에서 half 지점쯤에서 절반 높이가 되도록 잡아 꼬리가 길고 부드럽게 이어진다
 */
const tailControls = (peak: Point, edge: Point, half: number) => {
  const dir = edge.x < peak.x ? -1 : 1;
  const dist = Math.abs(edge.x - peak.x);
  const near = Math.min(half / 2, dist * 0.5);
  const far = Math.min(Math.max((4 * dist - 2.5 * half) / 3, dist * 0.3), dist * 0.85);
  return {
    near: { x: peak.x + dir * near, y: peak.y },
    far: { x: edge.x - dir * far, y: edge.y },
  };
};

/** 두 점 사이를 수평 접선의 S자 곡선으로 연결 */
const curveTo = (from: Point, to: Point) => {
  const midX = (from.x + to.x) / 2;
  return ` C ${midX} ${from.y} ${midX} ${to.y} ${to.x} ${to.y}`;
};

export default function MomentWaveChart({ moments, selectedId, onSelect }: MomentWaveChartProps) {
  const count = moments.length;
  const scrollRef = useRef<HTMLDivElement>(null);
  const didInitialScroll = useRef(false);

  // 0) 차트 전체 폭: 기본 370, 최소 간격으로 꼭짓점이 다 안 들어가면 넓힌다
  const totalWidth = Math.max(WIDTH, 2 * PEAK_SIDE_PADDING + (count - 1) * PEAK_MIN_GAP);

  // 1) 시간 간격에 비례해 x좌표 배치
  const minutes = moments.map((m) => toMinutes(m.time));
  const minTime = Math.min(...minutes);
  const span = Math.max(...minutes) - minTime;
  const rangeMax = totalWidth - (WIDTH - PEAK_X_MAX);
  const timeX = minutes.map((t) =>
    span === 0 ? totalWidth / 2 : PEAK_X_MIN + ((t - minTime) / span) * (rangeMax - PEAK_X_MIN),
  );

  // 2) 가까운 순간끼리는 최소 간격 이상 벌려서 라벨 겹침 + 곡선 꺾임 방지
  const peakX = spreadPositions(timeX, PEAK_MIN_GAP, PEAK_SIDE_PADDING, totalWidth - PEAK_SIDE_PADDING);

  // 꼭짓점 높이(px)와 좌표
  const heights = moments.map((m) => m.waveHeight * WAVE_MAX_HEIGHT);
  const peaks: Point[] = heights.map((h, i) => ({ x: peakX[i], y: BASE_Y - h }));

  // 맨 왼쪽/오른쪽 봉우리의 바깥쪽: 카드 끝까지 한 번에 부드럽게 이어지는 꼬리 곡선
  // - 정점 근처 모양은 안쪽(이웃 봉우리 쪽)과 비슷하게 맞춰서 정점이 둥근 파도의 가운데에 오고,
  //   그 뒤로는 수평선으로 뚝 끊기지 않고 서서히 낮아지며 끝까지 이어진다.
  const last = count - 1;
  const sideRatio = count > 1 ? VALLEY_RATIO : SINGLE_SIDE_RATIO;
  const leftY = BASE_Y - (count > 1 ? Math.min(heights[0], heights[1]) : heights[0]) * sideRatio;
  const rightY = BASE_Y - (count > 1 ? Math.min(heights[last], heights[last - 1]) : heights[last]) * sideRatio;
  const leftHalf = count > 1 ? (peakX[1] - peakX[0]) / 2 : SINGLE_SIDE_DISTANCE; // 안쪽 파도 반폭
  const rightHalf = count > 1 ? (peakX[last] - peakX[last - 1]) / 2 : SINGLE_SIDE_DISTANCE;

  const leftTail = tailControls(peaks[0], { x: 0, y: leftY }, leftHalf);
  const rightTail = tailControls(peaks[last], { x: totalWidth, y: rightY }, rightHalf);

  // 경로: 왼쪽 끝 → 첫 꼭짓점 → (골짜기 → 꼭짓점)* → 마지막 꼭짓점 → 오른쪽 끝
  const points: Point[] = [];
  peaks.forEach((peak, i) => {
    if (i > 0) {
      points.push({
        x: (peakX[i - 1] + peakX[i]) / 2,
        y: BASE_Y - Math.min(heights[i - 1], heights[i]) * VALLEY_RATIO,
      });
    }
    points.push(peak);
  });

  let linePath = `M 0 ${leftY} C ${leftTail.far.x} ${leftTail.far.y} ${leftTail.near.x} ${leftTail.near.y} ${peaks[0].x} ${peaks[0].y}`;
  for (let i = 1; i < points.length; i++) linePath += curveTo(points[i - 1], points[i]);
  linePath += ` C ${rightTail.near.x} ${rightTail.near.y} ${rightTail.far.x} ${rightTail.far.y} ${totalWidth} ${rightY}`;
  // 곡선 아래 영역(바닥선까지) 채우기
  const areaPath = `${linePath} L ${totalWidth} ${BASE_Y} L 0 ${BASE_Y} Z`;

  // 선택된 Moment를 카드 가운데로 스크롤 (처음엔 즉시, 이후엔 부드럽게)
  const selectedIndex = moments.findIndex((m) => m.id === selectedId);
  const selectedX = selectedIndex >= 0 ? peakX[selectedIndex] : 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = (selectedX / totalWidth) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: didInitialScroll.current ? 'smooth' : 'auto' });
    didInitialScroll.current = true;
  }, [selectedX, totalWidth]);

  return (
    <div className="relative mx-auto aspect-[370/351] w-full max-w-[370px] overflow-hidden rounded-[18px] border border-[#DFE9EE] bg-[#FAFCFD]">
      {/* 가로 스크롤 영역 (스크롤바는 숨김) */}
      <div
        ref={scrollRef}
        className="absolute inset-0 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* 차트 본체: 폭은 카드 폭 기준 비율 (370 → 100%, 더 넓으면 그만큼 스크롤) */}
        <div className="relative h-full" style={{ width: `${(totalWidth / WIDTH) * 100}%` }}>
          <svg viewBox={`0 0 ${totalWidth} ${HEIGHT}`} className="absolute inset-0 h-full w-full">
            <defs>
              {/* 위: 파도색 15% → 아래: 투명 */}
              <linearGradient id="wave-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={WAVE_COLOR} stopOpacity={0.15} />
                <stop offset="100%" stopColor={WAVE_COLOR} stopOpacity={0} />
              </linearGradient>
            </defs>

            {/* 파도 영역 + 선 */}
            <path d={areaPath} fill="url(#wave-fill)" />
            <path d={linePath} fill="none" stroke={WAVE_COLOR} strokeWidth={3} />

            {/* 바닥선 */}
            <line x1={0} y1={BASE_Y} x2={totalWidth} y2={BASE_Y} stroke={BASELINE_COLOR} strokeWidth={1.5} />

            {/* 꼭짓점마다: 바닥까지 이어지는 점선 + 점 */}
            {moments.map((moment, i) => {
              const peak = peaks[i];
              const isSelected = moment.id === selectedId;
              return (
                <g key={moment.id} onClick={() => onSelect(moment.id)} className="cursor-pointer">
                  <line
                    x1={peak.x}
                    y1={peak.y}
                    x2={peak.x}
                    y2={BASE_Y}
                    stroke={GUIDE_COLOR}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                  {/* 선택된 점: 바깥 연한 링 + 채워진 점 / 나머지: 흰 점 + 테두리 */}
                  {isSelected && (
                    <circle cx={peak.x} cy={peak.y} r={11} fill="#FCFEFF" stroke="rgba(53, 110, 144, 0.2)" strokeWidth={1.5} />
                  )}
                  <circle
                    cx={peak.x}
                    cy={peak.y}
                    r={isSelected ? 6.5 : 6}
                    fill={isSelected ? '#356E90' : '#FFFFFF'}
                    stroke={WAVE_COLOR}
                    strokeWidth={2.5}
                  />
                  {/* 터치하기 쉽게 투명한 큰 클릭 영역 */}
                  <circle cx={peak.x} cy={peak.y} r={18} fill="transparent" />
                </g>
              );
            })}
          </svg>

          {/* 하단 라벨: 꼭짓점 x좌표와 같은 비율(%)에 배치. 선택 여부와 상관없이 모두 #346E90 */}
          {moments.map((moment, i) => (
            <button
              key={moment.id}
              type="button"
              onClick={() => onSelect(moment.id)}
              style={{
                left: `${(peaks[i].x / totalWidth) * 100}%`,
                top: `${((BASE_Y + 8) / HEIGHT) * 100}%`,
              }}
              className="absolute flex -translate-x-1/2 flex-col items-center gap-[10px] whitespace-nowrap leading-[1.2] text-[#346E90]"
            >
              <span className="text-[12px] font-semibold">{moment.time}</span>
              <span className="text-[11px]">{moment.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}