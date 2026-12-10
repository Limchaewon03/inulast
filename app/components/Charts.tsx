"use client";

import React, { useState } from "react";

export interface ChartDatum {
  label: string;
  value: number;
  subLabel?: string;
  color?: string;
  unit?: string;
}

const DEFAULT_COLORS = [
  "#2563eb", // blue-600
  "#0ea5e9", // sky-500
  "#10b981", // emerald-500
  "#f59e0b", // amber-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
  "#6366f1", // indigo-500
  "#14b8a6", // teal-500
];

interface BarChartProps {
  data: ChartDatum[];
  unit?: string;
  height?: number;
  horizontal?: boolean;
  barColor?: string;
}

export function InteractiveBarChart({
  data,
  unit = "개",
  height = 220,
  horizontal = false,
  barColor = "#2563eb",
}: BarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((acc, d) => acc + d.value, 0);

  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-slate-400">
        표시할 데이터가 없습니다.
      </div>
    );
  }

  if (horizontal) {
    return (
      <div className="space-y-3">
        {data.map((item, idx) => {
          const pct = (item.value / maxVal) * 100;
          const share = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0";
          const isHovered = hoveredIndex === idx;
          const color = item.color ?? barColor;

          return (
            <div
              key={item.label}
              className="relative group"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium text-slate-700 truncate max-w-[140px]">
                  {item.label}
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {item.value.toLocaleString()}
                  {item.unit ?? unit}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(pct, 4)}%`,
                    backgroundColor: color,
                    opacity: hoveredIndex === null || isHovered ? 1 : 0.45,
                  }}
                />
              </div>
              {isHovered && (
                <div className="absolute right-0 -top-9 z-20 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg pointer-events-none whitespace-nowrap">
                  <span className="font-semibold">{item.label}</span>: {item.value.toLocaleString()}
                  {item.unit ?? unit} ({share}%)
                  {item.subLabel ? ` · ${item.subLabel}` : ""}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative pt-6" style={{ height }}>
      <div className="flex h-full items-end gap-2 sm:gap-3 border-b border-slate-200 pb-6">
        {data.map((item, idx) => {
          const pct = (item.value / maxVal) * 100;
          const share = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0";
          const isHovered = hoveredIndex === idx;
          const color = item.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

          return (
            <div
              key={item.label}
              className="relative flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {isHovered && (
                <div className="absolute -top-8 z-20 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg pointer-events-none whitespace-nowrap">
                  <div className="font-semibold">{item.label}</div>
                  <div>
                    {item.value.toLocaleString()}
                    {item.unit ?? unit} ({share}%)
                  </div>
                  {item.subLabel && <div className="text-slate-300">{item.subLabel}</div>}
                </div>
              )}
              <span className="mb-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                {item.value.toLocaleString()}
              </span>
              <div
                className="w-full max-w-[44px] rounded-t-md transition-all duration-300"
                style={{
                  height: `${Math.max(pct, 6)}%`,
                  backgroundColor: color,
                  opacity: hoveredIndex === null || isHovered ? 1 : 0.45,
                  transform: isHovered ? "translateY(-2px)" : "none",
                }}
              />
              <span className="absolute -bottom-6 text-[11px] font-medium text-slate-600 truncate max-w-full text-center">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface DonutChartProps {
  data: ChartDatum[];
  unit?: string;
  centerLabel?: string;
}

export function InteractiveDonutChart({
  data,
  unit = "개",
  centerLabel = "전체",
}: DonutChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const total = data.reduce((acc, d) => acc + d.value, 0);

  if (data.length === 0 || total === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-slate-400">
        표시할 데이터가 없습니다.
      </div>
    );
  }

  const size = 164;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  const hoveredItem = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {data.map((item, idx) => {
            const fraction = item.value / total;
            const dashArray = `${fraction * circumference} ${circumference}`;
            const dashOffset = -cumulativeOffset * circumference;
            cumulativeOffset += fraction;
            const isHovered = hoveredIndex === idx;
            const color = item.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

            return (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={isHovered ? strokeWidth + 5 : strokeWidth}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-200"
                style={{
                  opacity: hoveredIndex === null || isHovered ? 1 : 0.4,
                }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
          {hoveredItem ? (
            <>
              <span className="text-[11px] font-medium text-slate-500 truncate max-w-[90px]">
                {hoveredItem.label}
              </span>
              <span className="text-lg font-bold text-slate-900 tabular-nums">
                {((hoveredItem.value / total) * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {hoveredItem.value.toLocaleString()}
                {unit}
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-medium text-slate-500">{centerLabel}</span>
              <span className="text-xl font-bold text-slate-900 tabular-nums">
                {total.toLocaleString()}
                {unit}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {data.map((item, idx) => {
          const share = ((item.value / total) * 100).toFixed(1);
          const color = item.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const isHovered = hoveredIndex === idx;

          return (
            <div
              key={item.label}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                isHovered ? "bg-slate-100" : "hover:bg-slate-50"
              }`}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="font-medium text-slate-700 truncate">{item.label}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums flex-shrink-0">
                <span className="font-semibold text-slate-900">
                  {item.value.toLocaleString()}
                  {unit}
                </span>
                <span className="text-slate-400 w-11 text-right">{share}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
