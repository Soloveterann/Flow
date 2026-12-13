import {useMemo} from 'react';
import {FACE_OFF, florianRadii, roundedTilePath, WCA_COLORS, type NetFace} from '../../domain/lookahead';

export interface CubeNetSvgProps {
  cubeState: NetFace[];
}

export function CubeNetSvg({cubeState}: CubeNetSvgProps) {
  const {width, height, paths} = useMemo(() => {
    const CELL = 30;
    const BEZEL = 0.042;
    const TILE_GAP = 3.2;
    const FACE_GAP = 7.5;
    const FACE_SIZE = CELL * 3 + TILE_GAP * 2;
    const W = FACE_SIZE * 4 + FACE_GAP * 3 + 2;
    const H = FACE_SIZE * 3 + FACE_GAP * 2 + 2;
    const LAYOUT: Array<[NetFace, number, number]> = [
      ['U', 1, 0],
      ['L', 0, 1],
      ['F', 1, 1],
      ['R', 2, 1],
      ['B', 3, 1],
      ['D', 1, 2],
    ];
    const items = [];
    for (const [face, fx, fy] of LAYOUT) {
      const ox = 1 + fx * (FACE_SIZE + FACE_GAP);
      const oy = 1 + fy * (FACE_SIZE + FACE_GAP);
      const off = FACE_OFF[face];
      for (let rw = 0; rw < 3; rw++) {
        for (let cl = 0; cl < 3; cl++) {
          const tx = ox + cl * (CELL + TILE_GAP);
          const ty = oy + rw * (CELL + TILE_GAP);
          const stickerR = florianRadii(rw, cl).map(v => Math.max(0, v - BEZEL));
          const color = WCA_COLORS[cubeState[off + rw * 3 + cl]];
          const tileD = roundedTilePath(tx, ty, CELL, stickerR);
          items.push(
            <path
              key={`${face}-${rw}-${cl}`}
              d={tileD}
              fill={color}
              stroke="rgba(15,23,42,0.22)"
              strokeWidth={0.85}
            />,
          );
        }
      }
    }
    return {width: W, height: H, paths: items};
  }, [cubeState]);

  return (
    <div className="sm-net-wrap">
      <div className="t-well sm-recessed sm-net-box">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="sm-net-svg"
          role="img"
          aria-label="Scrambled 3 by 3 cube net in standard WCA orientation, white top and green front"
        >
          {paths}
        </svg>
      </div>
    </div>
  );
}
