import { Suspense } from "react";
import { loadCourses } from "./lib/loadCourses";
import DashboardClient from "./components/DashboardClient";

async function DashboardLoader() {
  const courses = await loadCourses();
  return <DashboardClient courses={courses} />;
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f6f8] text-sm text-slate-500">
          인천대학교 교과목 데이터를 불러오는 중입니다...
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
