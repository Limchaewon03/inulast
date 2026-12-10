"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Users,
  TrendingUp,
  Globe,
  ChevronRight,
  Home,
  Search,
  Building2,
  GraduationCap,
  Sparkles,
  X,
  LayoutGrid,
  Download,
  Loader2,
  Calendar,
  GitCompare,
  Plus,
  Check,
} from "lucide-react";
import type { Course } from "../lib/loadCourses";
import {
  InteractiveBarChart,
  InteractiveDonutChart,
  ChartDatum,
} from "./Charts";
import {
  CourseHighlights,
  TimetableModal,
  CompareModal,
  AiChatWidget,
} from "./ExtraFeatures";

const COLLEGE_MASCOTS: Record<string, string> = {
  인문대학: "/inu-grad.png",
  자연과학대학: "/college-science.png",
  사회과학대학: "/college-social.png",
  글로벌정경대학: "/college-global.png",
  공과대학: "/college-eng.png",
  정보기술대학: "/college-it.png",
  경영대학: "/college-biz.png",
  예술체육대학: "/college-arts.png",
  사범대학: "/college-edu.png",
  도시과학대학: "/college-urban.png",
  생명과학기술대학: "/torch-base.png",
  융합자유전공대학: "/torch-base.png",
  교양: "/torch-base.png",
  단과대구분없음: "/college-none.png",
  "단과대구분없음(법학)": "/college-law.png",
};

const DAYS_ORDER = ["월", "화", "수", "목", "금", "토", "기타"];
const TIME_SLOTS_ORDER = [
  "오전 (09~11시)",
  "점심 (11~13시)",
  "오후1 (13~15시)",
  "오후2 (15~17시)",
  "야간 (17시~)",
  "미지정",
];

export default function DashboardClient({ courses }: { courses: Course[] }) {
  const [selectedCollege, setSelectedCollege] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [completionFilter, setCompletionFilter] = useState<string>("전체");
  const [foreignOnly, setForeignOnly] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMarkdown, setAiMarkdown] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiModelUsed, setAiModelUsed] = useState("");
  const [visibleRows, setVisibleRows] = useState(50);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [isTimetableOpen, setIsTimetableOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const colleges = useMemo(
    () => Array.from(new Set(courses.map((c) => c.college))),
    [courses]
  );

  const collegeDepartments = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return colleges
      .map((college) => {
        const depts = Array.from(
          new Set(
            courses.filter((c) => c.college === college).map((c) => c.department)
          )
        );
        if (!q) return { college, departments: depts };
        const collegeMatches = college.toLowerCase().includes(q);
        const filteredDepts = collegeMatches
          ? depts
          : depts.filter((d) => d.toLowerCase().includes(q));
        return { college, departments: filteredDepts };
      })
      .filter((item) => item.departments.length > 0);
  }, [colleges, courses, sidebarSearch]);

  const totalDeptCount = useMemo(
    () => new Set(courses.map((c) => c.department)).size,
    [courses]
  );

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (selectedCollege && c.college !== selectedCollege) return false;
      if (selectedDepartment && c.department !== selectedDepartment) return false;
      return true;
    });
  }, [courses, selectedCollege, selectedDepartment]);

  const completionTypes = useMemo(
    () => Array.from(new Set(filteredCourses.map((c) => c.completionType))),
    [filteredCourses]
  );

  // 1. KPIs
  const kpis = useMemo(() => {
    const totalCourses = filteredCourses.length;
    const totalEnrolled = filteredCourses.reduce((sum, c) => sum + c.enrolled, 0);
    const totalCapacity = filteredCourses.reduce((sum, c) => sum + c.capacity, 0);
    const avgEnrollmentRate =
      totalCapacity > 0 ? (totalEnrolled / totalCapacity) * 100 : 0;
    const foreignCount = filteredCourses.filter((c) => c.isForeignLanguage).length;
    const foreignRatio = totalCourses > 0 ? (foreignCount / totalCourses) * 100 : 0;

    return {
      totalCourses,
      totalEnrolled,
      avgEnrollmentRate,
      foreignRatio,
      foreignCount,
    };
  }, [filteredCourses]);

  // 2. 이수구분별 강좌수 & 평균 수강인원
  const completionCountData: ChartDatum[] = useMemo(() => {
    const map = new Map<string, { count: number; enrolled: number }>();
    for (const c of filteredCourses) {
      const prev = map.get(c.completionType) ?? { count: 0, enrolled: 0 };
      map.set(c.completionType, {
        count: prev.count + 1,
        enrolled: prev.enrolled + c.enrolled,
      });
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 8)
      .map(([label, info]) => ({
        label,
        value: info.count,
        subLabel: `수강인원 ${info.enrolled.toLocaleString()}명`,
      }));
  }, [filteredCourses]);

  const completionAvgEnrolledData: ChartDatum[] = useMemo(() => {
    const map = new Map<string, { count: number; enrolled: number }>();
    for (const c of filteredCourses) {
      const prev = map.get(c.completionType) ?? { count: 0, enrolled: 0 };
      map.set(c.completionType, {
        count: prev.count + 1,
        enrolled: prev.enrolled + c.enrolled,
      });
    }
    return Array.from(map.entries())
      .map(([label, info]) => ({
        label,
        value: info.count > 0 ? Math.round(info.enrolled / info.count) : 0,
        unit: "명",
        subLabel: `${info.count}개 강좌 평균`,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [filteredCourses]);

  // 3. 수업방법 유형 분포 & 학점 구성 비율
  const methodData: ChartDatum[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of filteredCourses) {
      map.set(c.method, (map.get(c.method) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [filteredCourses]);

  const creditData: ChartDatum[] = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of filteredCourses) {
      map.set(c.credits, (map.get(c.credits) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cr, value]) => ({
        label: `${cr}학점`,
        value,
      }));
  }, [filteredCourses]);

  // 4. 담당 교수별 강좌 수 (TOP 8)
  const professorTop8Data: ChartDatum[] = useMemo(() => {
    const map = new Map<string, { count: number; enrolled: number }>();
    for (const c of filteredCourses) {
      if (!c.professor || c.professor === "미지정") continue;
      const prev = map.get(c.professor) ?? { count: 0, enrolled: 0 };
      map.set(c.professor, {
        count: prev.count + 1,
        enrolled: prev.enrolled + c.enrolled,
      });
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1].count - a[1].count || b[1].enrolled - a[1].enrolled)
      .slice(0, 8)
      .map(([prof, info]) => ({
        label: `${prof} 교수`,
        value: info.count,
        subLabel: `총 수강 ${info.enrolled.toLocaleString()}명`,
      }));
  }, [filteredCourses]);

  // 5. 요일별 수업 강좌 수
  const dayData: ChartDatum[] = useMemo(() => {
    return DAYS_ORDER.map((day) => {
      const list = filteredCourses.filter((c) => c.day === day);
      return {
        label: day === "기타" ? "기타/미지정" : `${day}요일`,
        value: list.length,
        subLabel: `수강 ${list.reduce((s, c) => s + c.enrolled, 0).toLocaleString()}명`,
      };
    }).filter((d) => d.value > 0);
  }, [filteredCourses]);

  // 6. 수업 시간별 강좌 수
  const timeSlotData: ChartDatum[] = useMemo(() => {
    return TIME_SLOTS_ORDER.map((slot) => {
      const list = filteredCourses.filter((c) => c.timeSlot === slot);
      return {
        label: slot.split(" ")[0],
        value: list.length,
        subLabel: slot,
      };
    }).filter((d) => d.value > 0);
  }, [filteredCourses]);

  // 7. 대학별 강좌 분석 요약
  const collegeSummary = useMemo(() => {
    return colleges.map((college) => {
      const list = courses.filter((c) => c.college === college);
      const enrolled = list.reduce((s, c) => s + c.enrolled, 0);
      const capacity = list.reduce((s, c) => s + c.capacity, 0);
      const rate = capacity > 0 ? (enrolled / capacity) * 100 : 0;
      const foreign = list.filter((c) => c.isForeignLanguage).length;
      const foreignRate = list.length > 0 ? (foreign / list.length) * 100 : 0;
      return {
        college,
        courseCount: list.length,
        enrolled,
        rate,
        foreignRate,
      };
    });
  }, [colleges, courses]);

  // 8. 상세 강좌 정보 테이블 필터
  const detailedCourses = useMemo(() => {
    return filteredCourses.filter((c) => {
      if (completionFilter !== "전체" && c.completionType !== completionFilter) {
        return false;
      }
      if (foreignOnly && !c.isForeignLanguage) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.professor.toLowerCase().includes(q) ||
          c.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filteredCourses, completionFilter, foreignOnly, searchQuery]);

  const handleSelectCollege = (college: string | null) => {
    setSelectedCollege(college);
    setSelectedDepartment(null);
    setVisibleRows(50);
  };

  const scopeName =
    selectedDepartment ?? selectedCollege ?? "인천대학교 전체";

  const handleOpenAiAnalysis = async () => {
    setIsAiModalOpen(true);
    setAiLoading(true);
    setAiError("");
    setAiMarkdown("");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scopeName,
          totalCourses: kpis.totalCourses,
          totalEnrolled: kpis.totalEnrolled,
          avgEnrollmentRate: kpis.avgEnrollmentRate,
          foreignRatio: kpis.foreignRatio,
          foreignCount: kpis.foreignCount,
          completionBreakdown: completionCountData.map((d) => ({
            label: d.label,
            value: d.value,
          })),
          methodBreakdown: methodData.map((d) => ({
            label: d.label,
            value: d.value,
          })),
          dayBreakdown: dayData.map((d) => ({
            label: d.label,
            value: d.value,
          })),
          timeBreakdown: timeSlotData.map((d) => ({
            label: d.label,
            value: d.value,
          })),
          topProfessors: professorTop8Data.map((d) => ({
            label: d.label,
            value: d.value,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "AI 분석 요청에 실패했습니다.");
      } else {
        setAiMarkdown(data.markdown);
        setAiModelUsed(data.model || "gemini-3.1-flash-lite");
      }
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "네트워크 오류가 발생했습니다."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!aiMarkdown) return;
    const blob = new Blob([aiMarkdown], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = scopeName.replace(/[\s/\\:*?"<>|]+/g, "_");
    a.href = url;
    a.download = `강의분석_${safeName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-slate-900 flex flex-col lg:flex-row">
      {/* 좌측 사이드 메뉴: 인천대학교 대학 및 학과(부) 탐색 */}
      <aside className="w-full lg:w-68 flex-shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col lg:h-screen lg:sticky lg:top-0">
        <div className="p-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 mb-3">
            <img
              src="/INU.png"
              alt="인천대학교 로고"
              className="h-9 w-9 rounded-lg object-cover border border-slate-200 flex-shrink-0"
            />
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">
                인천대학교
              </div>
              <div className="text-[11px] text-slate-500">
                대학 및 학과(부) 탐색
              </div>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="대학 또는 학과 검색..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="p-3 flex-1 overflow-y-auto space-y-3">
          <button
            type="button"
            onClick={() => handleSelectCollege(null)}
            className={`w-full rounded-lg px-3 py-2 text-xs font-semibold transition-colors flex items-center justify-between ${
              !selectedCollege
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <span className="flex items-center gap-2">
              <LayoutGrid className="h-3.5 w-3.5" />
              전체
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                !selectedCollege
                  ? "bg-slate-700 text-slate-200"
                  : "bg-white text-slate-600"
              }`}
            >
              ALL
            </span>
          </button>

          <div className="px-1 text-[11px] font-semibold text-slate-400">
            대학(원) 목록 ({collegeDepartments.length})
          </div>

          <nav aria-label="대학 및 학과 사이드 메뉴" className="space-y-3">
            {collegeDepartments.map(({ college, departments: depts }) => {
              const isCollegeSelected =
                selectedCollege === college && !selectedDepartment;
              return (
                <div key={college} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => handleSelectCollege(college)}
                    className={`w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors flex items-center justify-between ${
                      isCollegeSelected
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <GraduationCap className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{college}</span>
                      <img
                        src={COLLEGE_MASCOTS[college] ?? "/torch-base.png"}
                        alt={`${college} 마스코트`}
                        className="h-5 w-5 object-contain flex-shrink-0"
                      />
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                      {depts.length}
                    </span>
                  </button>
                  <ul className="ml-3 border-l border-slate-200 pl-2.5 space-y-0.5">
                    {depts.map((dept) => {
                      const isDeptSelected =
                        selectedCollege === college &&
                        selectedDepartment === dept;
                      return (
                        <li key={dept}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCollege(college);
                              setSelectedDepartment(dept);
                              setVisibleRows(50);
                            }}
                            className={`w-full text-left rounded-md px-2 py-1 text-xs transition-colors ${
                              isDeptSelected
                                ? "bg-slate-900 font-semibold text-white"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            }`}
                          >
                            {dept}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400">
          전체 {colleges.length}개 대학 · {totalDeptCount}개 학과(부)
        </div>
      </aside>

      {/* 우측 메인 콘텐츠 */}
      <div className="flex-1 min-w-0">
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-20 space-y-6">
          {/* 상단 브레드크럼 & 타이틀 & AI 강의 분석 버튼 */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <nav
                aria-label="소속대학 및 학과 브레드크럼"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => handleSelectCollege(null)}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors ${
                    !selectedCollege
                      ? "text-slate-900 font-semibold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Home className="h-3 w-3" />
                  전체 대시보드
                </button>

                {selectedCollege && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    <button
                      type="button"
                      onClick={() => setSelectedDepartment(null)}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors ${
                        selectedCollege && !selectedDepartment
                          ? "text-slate-900 font-semibold"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <Building2 className="h-3 w-3" />
                      {selectedCollege}
                    </button>
                  </>
                )}

                {selectedDepartment && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-slate-900">
                      {selectedDepartment}
                    </span>
                  </>
                )}
              </nav>

              <div className="mt-2.5 flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  인천대학교 교과목 대시보드
                </h1>
                <img
                  src={
                    selectedCollege
                      ? COLLEGE_MASCOTS[selectedCollege] ?? "/torch-base.png"
                      : "/torch.png"
                  }
                  alt={
                    selectedCollege
                      ? `${selectedCollege} 마스코트`
                      : "인천대학교 마스코트 횃불이"
                  }
                  className="h-10 w-10 object-contain flex-shrink-0 rounded-lg"
                />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {selectedDepartment
                  ? `${selectedCollege} > ${selectedDepartment}`
                  : selectedCollege ?? "전체"}{" "}
                | {kpis.totalCourses.toLocaleString()}개 강좌
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <GitCompare className="h-3.5 w-3.5" />
                학과 1:1 비교
              </button>
              <button
                type="button"
                onClick={() => setIsTimetableOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Calendar className="h-3.5 w-3.5 text-blue-600" />
                내 시간표 ({selectedCourseIds.length})
              </button>
              <button
                type="button"
                onClick={handleOpenAiAnalysis}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                AI 강의 분석
              </button>
            </div>
          </div>

          {/* KPI 카드 4개 */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 flex-shrink-0">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  총 강좌 수
                </div>
                <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                  {kpis.totalCourses.toLocaleString()}개
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 flex-shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  총 수강인원
                </div>
                <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                  {kpis.totalEnrolled.toLocaleString()}명
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 flex-shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  평균 수강률
                </div>
                <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                  {kpis.avgEnrollmentRate.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 flex-shrink-0">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  원어강의 비율
                </div>
                <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                  {kpis.foreignRatio.toFixed(1)}%
                </div>
              </div>
            </div>
          </section>

          {/* 이수구분별 강좌수 & 평균 수강인원 */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  이수구분별 강좌 수
                </h2>
                <p className="text-xs text-slate-500">
                  이수구분 기준 강좌 분포 (내림차순)
                </p>
              </div>
              <InteractiveBarChart
                data={completionCountData}
                unit="개"
                horizontal
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  이수구분별 평균 수강인원
                </h2>
                <p className="text-xs text-slate-500">
                  이수구분별 강좌당 평균 수강인원 (내림차순)
                </p>
              </div>
              <InteractiveBarChart
                data={completionAvgEnrolledData}
                unit="명"
                horizontal
                barColor="#0ea5e9"
              />
            </div>
          </section>

          {/* 수업방법 유형 분포 & 학점 구성 비율 */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  수업방법 유형 분포
                </h2>
                <p className="text-xs text-slate-500">
                  차트 영역에 마우스를 올리면 유형별 비율을 확인할 수 있습니다.
                </p>
              </div>
              <InteractiveDonutChart
                data={methodData}
                unit="개"
                centerLabel="수업방법"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  학점 구성 비율
                </h2>
                <p className="text-xs text-slate-500">
                  학점별 강좌의 구성 비율입니다.
                </p>
              </div>
              <InteractiveDonutChart
                data={creditData}
                unit="개"
                centerLabel="학점구성"
              />
            </div>
          </section>

          {/* 담당 교수별 강좌 수(TOP8), 요일별 수업 강좌 수, 수업 시간별 강좌 수 */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  담당 교수별 강좌 수 (TOP 8)
                </h2>
                <p className="text-xs text-slate-500">
                  개설 강좌 수 기준 상위 8명의 교수진입니다.
                </p>
              </div>
              <InteractiveBarChart
                data={professorTop8Data}
                unit="개"
                horizontal
                barColor="#2563eb"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-2">
                <h2 className="text-base font-bold text-slate-900">
                  요일별 수업 강좌 수
                </h2>
                <p className="text-xs text-slate-500">
                  요일별 개설 강좌 분포입니다.
                </p>
              </div>
              <InteractiveBarChart data={dayData} unit="개" height={240} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-2">
                <h2 className="text-base font-bold text-slate-900">
                  수업 시간별 강좌 수
                </h2>
                <p className="text-xs text-slate-500">
                  시간대별 강좌 집중도를 보여줍니다.
                </p>
              </div>
              <InteractiveBarChart data={timeSlotData} unit="개" height={240} />
            </div>
          </section>

          {/* 인기 강좌 & 폐강 위험 강좌 */}
          <CourseHighlights courses={filteredCourses} />

          {/* 대학별 강좌 분석 요약 */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  대학별 강좌 분석 요약
                </h2>
                <p className="text-xs text-slate-500">
                  행을 클릭하면 해당 소속대학으로 대시보드가 필터링됩니다.
                </p>
              </div>
              {selectedCollege && (
                <button
                  type="button"
                  onClick={() => handleSelectCollege(null)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  전체 대학 보기
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 px-3">소속대학</th>
                    <th className="py-2.5 px-3 text-right">강좌수</th>
                    <th className="py-2.5 px-3 text-right">총 수강인원</th>
                    <th className="py-2.5 px-3 text-right">평균 수강률</th>
                    <th className="py-2.5 px-3 text-right">원어 강의 비율</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {collegeSummary.map((row) => {
                    const isSelected = selectedCollege === row.college;
                    return (
                      <tr
                        key={row.college}
                        onClick={() =>
                          handleSelectCollege(isSelected ? null : row.college)
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-blue-50/70" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="py-3 px-3 font-semibold text-slate-800">
                          {row.college}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {row.courseCount.toLocaleString()}개
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {row.enrolled.toLocaleString()}명
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          <span className="font-medium text-slate-900">
                            {row.rate.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {row.foreignRate.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 상세 강좌 정보 */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  상세 강좌 정보
                </h2>
                <p className="text-xs text-slate-500">
                  검색 결과: 총 {detailedCourses.length.toLocaleString()}개 강좌
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVisibleRows(50);
                    }}
                    placeholder="강좌명, 코드, 교수 검색"
                    className="rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <select
                  value={completionFilter}
                  onChange={(e) => {
                    setCompletionFilter(e.target.value);
                    setVisibleRows(50);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="전체">전체 이수구분</option>
                  {completionTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={foreignOnly}
                    onChange={(e) => {
                      setForeignOnly(e.target.checked);
                      setVisibleRows(50);
                    }}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>원어강의만</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const header =
                      "학수번호,강좌명,소속대학,소속학과,이수구분,학점,수업방법,담당교수,요일,시간대,수강인원,정원\n";
                    const rows = detailedCourses
                      .map((c) =>
                        [
                          c.code,
                          `"${c.name.replace(/"/g, '""')}"`,
                          c.college,
                          c.department,
                          c.completionType,
                          c.credits,
                          c.method,
                          c.professor,
                          c.day,
                          c.timeSlot,
                          c.enrolled,
                          c.capacity,
                        ].join(",")
                      )
                      .join("\n");
                    const blob = new Blob(["\uFEFF" + header + rows], {
                      type: "text/csv;charset=utf-8;",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `강좌목록_${scopeName.replace(/\s+/g, "_")}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV 다운로드
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 px-3">학수번호</th>
                    <th className="py-2.5 px-3">강좌명</th>
                    <th className="py-2.5 px-3">소속학과</th>
                    <th className="py-2.5 px-3">이수구분</th>
                    <th className="py-2.5 px-3">학점</th>
                    <th className="py-2.5 px-3">수업방법</th>
                    <th className="py-2.5 px-3">담당교수</th>
                    <th className="py-2.5 px-3">시간표</th>
                    <th className="py-2.5 px-3 text-right">수강인원/정원</th>
                    <th className="py-2.5 px-3 text-center">시간표</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detailedCourses.slice(0, visibleRows).map((c) => {
                    const rate =
                      c.capacity > 0
                        ? Math.round((c.enrolled / c.capacity) * 100)
                        : 0;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono text-xs text-slate-500">
                          {c.code}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span>{c.name}</span>
                            {c.isForeignLanguage && (
                              <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">
                                원어
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {c.department}
                        </td>
                        <td className="py-3 px-3">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {c.completionType}
                          </span>
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          {c.credits}학점
                        </td>
                        <td className="py-3 px-3 text-slate-600">{c.method}</td>
                        <td className="py-3 px-3 text-slate-700">
                          {c.professor}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500">
                          {c.day} {c.timeSlot}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          <span className="font-semibold text-slate-900">
                            {c.enrolled}
                          </span>
                          <span className="text-slate-400">/{c.capacity}</span>
                          <span className="ml-1.5 text-xs text-blue-600 font-medium">
                            ({rate}%)
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {selectedCourseIds.includes(c.id) ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCourseIds((prev) =>
                                  prev.filter((id) => id !== c.id)
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              담김
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCourseIds((prev) => [...prev, c.id])
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              담기
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {detailedCourses.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-8 text-center text-sm text-slate-400"
                      >
                        조건에 맞는 강좌가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {detailedCourses.length > visibleRows && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleRows((prev) => prev + 50)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  더 보기 ({visibleRows} / {detailedCourses.length.toLocaleString()})
                </button>
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="font-medium text-slate-700">
              © 2026 인천대학교 교과목 대시보드 · 제작: Limchaewon
            </div>
            <div className="flex items-center gap-4">
              <a
                href="https://www.inu.ac.kr"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
              >
                인천대학교 홈페이지
              </a>
              <span className="text-slate-300">|</span>
              <a
                href="https://portal.inu.ac.kr"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
              >
                INU 포털
              </a>
            </div>
          </footer>
        </main>
      </div>

      {/* AI 강의 분석 모달 */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-amber-300">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    AI 강의 분석 리포트
                  </h3>
                  <p className="text-xs text-slate-500">
                    {scopeName}
                    {aiModelUsed ? ` · ${aiModelUsed}` : " · Gemini 3.1 Flash-Lite"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto text-sm text-slate-700">
              {aiLoading && (
                <div className="flex flex-col items-center justify-center py-10 gap-4 text-slate-500">
                  <img
                    src="/torch.png"
                    alt="인천대학교 마스코트 횃불이"
                    className="h-24 w-24 rounded-2xl object-cover shadow-md border border-slate-200 animate-bounce"
                  />
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-slate-900" />
                    <p className="text-xs font-medium text-center">
                      Gemini 3.1 Flash-Lite 모델로 강의 현황을 분석하고 있습니다...
                    </p>
                  </div>
                </div>
              )}

              {aiError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                  {aiError}
                </div>
              )}

              {!aiLoading && !aiError && aiMarkdown && (
                <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-slate-800 bg-slate-50 rounded-xl p-4 border border-slate-200">
                  {aiMarkdown}
                </pre>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={!aiMarkdown || aiLoading}
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                MD 파일 다운로드
              </button>
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
      <TimetableModal
        isOpen={isTimetableOpen}
        onClose={() => setIsTimetableOpen(false)}
        allCourses={courses}
        selectedCourses={courses.filter((c) =>
          selectedCourseIds.includes(c.id)
        )}
        onAdd={(id) =>
          setSelectedCourseIds((prev) =>
            prev.includes(id) ? prev : [...prev, id]
          )
        }
        onRemove={(id) =>
          setSelectedCourseIds((prev) => prev.filter((x) => x !== id))
        }
        onClear={() => setSelectedCourseIds([])}
      />

      <CompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        courses={courses}
      />

      <AiChatWidget courses={filteredCourses} scopeName={scopeName} />
    </div>
  );
}
