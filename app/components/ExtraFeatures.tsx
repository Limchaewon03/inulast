"use client";

import React, { useMemo, useState } from "react";
import {
  Flame,
  AlertTriangle,
  Calendar,
  X,
  Trash2,
  GitCompare,
  MessageSquare,
  Send,
  Loader2,
  Sparkles,
  Search,
  Plus,
} from "lucide-react";
import type { Course } from "../lib/loadCourses";

const DAYS = ["월", "화", "수", "목", "금"];
const SLOTS = [
  "오전 (09~11시)",
  "점심 (11~13시)",
  "오후1 (13~15시)",
  "오후2 (15~17시)",
  "야간 (17시~)",
];

/* 1. 인기 강좌 & 폐강 위험 강좌 모아보기 */
export function CourseHighlights({ courses }: { courses: Course[] }) {
  const [tab, setTab] = useState<"popular" | "risk">("popular");

  const popularCourses = useMemo(() => {
    return [...courses]
      .filter((c) => c.capacity > 0)
      .sort((a, b) => b.enrolled / b.capacity - a.enrolled / a.capacity)
      .slice(0, 10);
  }, [courses]);

  const riskCourses = useMemo(() => {
    return [...courses]
      .filter((c) => c.capacity > 0 && c.enrolled / c.capacity < 0.3)
      .sort((a, b) => a.enrolled / a.capacity - b.enrolled / b.capacity)
      .slice(0, 10);
  }, [courses]);

  const list = tab === "popular" ? popularCourses : riskCourses;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            인기 강좌 & 폐강 위험 강좌
          </h2>
          <p className="text-xs text-slate-500">
            수강률 기준 상위 인기 강좌와 30% 미만 폐강 위험 강좌를 확인합니다.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setTab("popular")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "popular"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            인기 강좌 TOP 10
          </button>
          <button
            type="button"
            onClick={() => setTab("risk")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "risk"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            폐강 위험 (30% 미만)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {list.map((c) => {
          const rate = Math.round((c.enrolled / c.capacity) * 100);
          return (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0 pr-3">
                <div className="font-semibold text-slate-900 truncate">
                  {c.name}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {c.department} · {c.professor} · {c.day} {c.timeSlot}
                </div>
              </div>
              <div className="text-right flex-shrink-0 tabular-nums">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 font-bold ${
                    rate >= 100
                      ? "bg-red-100 text-red-700"
                      : rate < 30
                      ? "bg-amber-100 text-amber-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {rate}%
                </span>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {c.enrolled}/{c.capacity}명
                </div>
              </div>
            </div>
          );
        })}
        {list.length === 0 && (
          <div className="col-span-2 py-6 text-center text-xs text-slate-400">
            해당 조건의 강좌가 없습니다.
          </div>
        )}
      </div>
    </section>
  );
}

/* 2. 나만의 시간표 시뮬레이터 모달 */
export function TimetableModal({
  isOpen,
  onClose,
  allCourses,
  selectedCourses,
  onAdd,
  onRemove,
  onClear,
}: {
  isOpen: boolean;
  onClose: () => void;
  allCourses: Course[];
  selectedCourses: Course[];
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState("");

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const selectedSet = new Set(selectedCourses.map((c) => c.id));
    return allCourses
      .filter(
        (c) =>
          !selectedSet.has(c.id) &&
          (c.name.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q) ||
            c.professor.toLowerCase().includes(q) ||
            c.department.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [query, allCourses, selectedCourses]);

  if (!isOpen) return null;

  const totalCredits = selectedCourses.reduce((s, c) => s + c.credits, 0);

  // 시간표 겹침 체크
  const conflicts = new Set<string>();
  const cellMap = new Map<string, Course[]>();
  for (const c of selectedCourses) {
    if (DAYS.includes(c.day) && SLOTS.includes(c.timeSlot)) {
      const key = `${c.day}-${c.timeSlot}`;
      const arr = cellMap.get(key) ?? [];
      arr.push(c);
      cellMap.set(key, arr);
      if (arr.length > 1) {
        conflicts.add(key);
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                나만의 시간표 시뮬레이터
              </h3>
              <p className="text-xs text-slate-500">
                담은 강좌 {selectedCourses.length}개 · 총 {totalCredits}학점
                {conflicts.size > 0 && (
                  <span className="ml-2 font-semibold text-red-600">
                    (시간 겹침 {conflicts.size}건 발생!)
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectedCourses.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                전체 비우기
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 relative">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="강좌명, 학수번호, 교수명, 학과로 검색해 바로 추가..."
              className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>
          {searchResults.length > 0 && (
            <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 divide-y divide-slate-200 max-h-40 overflow-y-auto">
              {searchResults.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between px-3 py-1.5 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <span className="font-semibold text-slate-900">
                      {c.name}
                    </span>
                    <span className="ml-2 text-slate-500">
                      {c.department} · {c.professor} · {c.day} {c.timeSlot} (
                      {c.credits}학점)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAdd(c.id);
                      setQuery("");
                    }}
                    className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-700 flex-shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    추가
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex-1 overflow-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600">
                <th className="border border-slate-200 p-2 w-28">시간대</th>
                {DAYS.map((d) => (
                  <th key={d} className="border border-slate-200 p-2">
                    {d}요일
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((slot) => (
                <tr key={slot}>
                  <td className="border border-slate-200 bg-slate-50/50 p-2 font-medium text-slate-600 text-center">
                    {slot}
                  </td>
                  {DAYS.map((day) => {
                    const key = `${day}-${slot}`;
                    const items = cellMap.get(key) ?? [];
                    const isConflict = conflicts.has(key);
                    return (
                      <td
                        key={key}
                        className={`border border-slate-200 p-1.5 align-top min-w-[110px] h-16 ${
                          isConflict ? "bg-red-50" : ""
                        }`}
                      >
                        <div className="space-y-1">
                          {items.map((c) => (
                            <div
                              key={c.id}
                              className={`rounded p-1.5 text-[11px] flex items-start justify-between gap-1 ${
                                isConflict
                                  ? "bg-red-100 text-red-900"
                                  : "bg-blue-50 text-blue-900"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-semibold truncate">
                                  {c.name}
                                </div>
                                <div className="text-[10px] opacity-75 truncate">
                                  {c.professor} · {c.credits}학점
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemove(c.id)}
                                className="text-slate-400 hover:text-red-600 flex-shrink-0"
                                title="삭제"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* 3. 단과대학/학과 1:1 비교 모달 */
export function CompareModal({
  isOpen,
  onClose,
  courses,
}: {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
}) {
  const departments = useMemo(
    () => Array.from(new Set(courses.map((c) => c.department))),
    [courses]
  );

  const [deptA, setDeptA] = useState(departments[0] ?? "");
  const [deptB, setDeptB] = useState(departments[1] ?? departments[0] ?? "");

  const getStats = (dept: string) => {
    const list = courses.filter((c) => c.department === dept);
    const total = list.length;
    const enrolled = list.reduce((s, c) => s + c.enrolled, 0);
    const cap = list.reduce((s, c) => s + c.capacity, 0);
    const rate = cap > 0 ? (enrolled / cap) * 100 : 0;
    const foreign =
      total > 0
        ? (list.filter((c) => c.isForeignLanguage).length / total) * 100
        : 0;
    return { total, enrolled, rate, foreign };
  };

  if (!isOpen) return null;

  const statsA = getStats(deptA);
  const statsB = getStats(deptB);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <GitCompare className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                학과 1:1 비교 분석
              </h3>
              <p className="text-xs text-slate-500">
                두 개 학과의 강좌 현황을 나란히 비교합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <select
            value={deptA}
            onChange={(e) => setDeptA(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={deptB}
            onChange={(e) => setDeptB(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
          {[
            {
              label: "총 강좌 수",
              a: `${statsA.total.toLocaleString()}개`,
              b: `${statsB.total.toLocaleString()}개`,
            },
            {
              label: "총 수강인원",
              a: `${statsA.enrolled.toLocaleString()}명`,
              b: `${statsB.enrolled.toLocaleString()}명`,
            },
            {
              label: "평균 수강률",
              a: `${statsA.rate.toFixed(1)}%`,
              b: `${statsB.rate.toFixed(1)}%`,
            },
            {
              label: "원어강의 비율",
              a: `${statsA.foreign.toFixed(1)}%`,
              b: `${statsB.foreign.toFixed(1)}%`,
            },
          ].map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-3 items-center px-4 py-3 text-center"
            >
              <div className="font-bold text-blue-700 tabular-nums">{row.a}</div>
              <div className="font-medium text-slate-500">{row.label}</div>
              <div className="font-bold text-emerald-700 tabular-nums">
                {row.b}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 4. AI 시간표·강의 추천 챗봇 */
export function AiChatWidget({
  courses,
  scopeName,
}: {
  courses: Course[];
  scopeName: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    { role: "user" | "ai"; text: string }[]
  >([
    {
      role: "ai",
      text: "안녕하세요! Gemini 3.1 Flash-Lite 기반 인천대 강의 도우미입니다. 시간표나 추천 강좌에 대해 물어보세요!",
    },
  ]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          scopeName,
          totalCourses: courses.length,
          sampleCourses: courses.slice(0, 60),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: res.ok
            ? data.answer
            : data.error || "답변을 가져오지 못했습니다.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: "네트워크 오류가 발생했습니다." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="w-80 sm:w-96 h-[440px] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <img
                src="/torch.png"
                alt="횃불이"
                className="h-6 w-6 rounded-md object-cover bg-white"
              />
              <span className="text-xs font-bold">AI 강의·시간표 도우미</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded p-1 hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 whitespace-pre-wrap leading-relaxed ${
                    m.role === "user"
                      ? "bg-slate-900 text-white"
                      : "bg-white border border-slate-200 text-slate-800"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-1.5 text-slate-400 px-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>답변 작성 중...</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="예: 금요일 공강 3학점 교양 추천해줘"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-slate-900 p-2 text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 pl-2.5 pr-4 py-2 text-xs font-semibold text-white shadow-lg hover:bg-slate-800 transition-transform hover:scale-105 cursor-pointer"
        >
          <img
            src="/torch.png"
            alt="횃불이"
            className="h-6 w-6 rounded-full object-cover bg-white"
          />
          AI 강의 도우미
        </button>
      )}
    </div>
  );
}
