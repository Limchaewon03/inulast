import fs from "fs";
import path from "path";

export interface Course {
  id: string;
  code: string;
  name: string;
  college: string;
  department: string;
  completionType: string;
  credits: number;
  method: string;
  professor: string;
  isForeignLanguage: boolean;
  enrolled: number;
  capacity: number;
  day: string;
  timeSlot: string;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function extractDay(schedule: string): string {
  const match = schedule.match(/(월|화|수|목|금|토)\(/);
  return match ? match[1] : "기타";
}

function extractTimeSlot(scheduleTime: string): string {
  const match = scheduleTime.match(/(\d{2}):\d{2}/);
  if (!match) return "미지정";
  const hour = parseInt(match[1], 10);
  if (hour < 11) return "오전 (09~11시)";
  if (hour < 13) return "점심 (11~13시)";
  if (hour < 15) return "오후1 (13~15시)";
  if (hour < 17) return "오후2 (15~17시)";
  return "야간 (17시~)";
}

export function loadCoursesFromCsv(): Course[] {
  const csvPath = path.join(process.cwd(), "종합강의시간표_26_2학기_수정.csv");
  if (!fs.existsSync(csvPath)) {
    return [];
  }

  const raw = fs.readFileSync(csvPath, "utf-8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return [];

  const courses: Course[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 27) continue;

    const id = cols[0] || String(i);
    const college = cols[2] || "기타";
    const department = cols[3] || "기타";
    const completionType = cols[5] || "기타";
    const code = cols[7] || "";
    const name = cols[8] || "";
    const professor = cols[10] || "미지정";
    const scheduleTime = cols[14] || cols[13] || "";
    const credits = parseInt(cols[16], 10) || 0;
    const capacity = parseInt(cols[20], 10) || 0;
    const enrolled = parseInt(cols[21], 10) || 0;
    const method = cols[26] || "기타";
    const foreignVal = (cols[29] || "").trim().toUpperCase();
    const isForeignLanguage = foreignVal !== "" && foreignVal !== "N";

    courses.push({
      id,
      code,
      name,
      college,
      department,
      completionType,
      credits,
      method,
      professor,
      isForeignLanguage,
      enrolled,
      capacity,
      day: extractDay(scheduleTime),
      timeSlot: extractTimeSlot(scheduleTime),
    });
  }

  return courses;
}

export async function loadCourses(): Promise<Course[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return loadCoursesFromCsv();
  }

  try {
    const allRows: Record<string, unknown>[] = [];
    const pageSize = 1000;
    let offset = 0;

    while (true) {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/inulast?select=*&order=순번.asc&limit=${pageSize}&offset=${offset}`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          cache: "no-store",
        }
      );

      if (!res.ok) break;
      const rows = (await res.json()) as Record<string, unknown>[];
      if (!Array.isArray(rows) || rows.length === 0) break;
      allRows.push(...rows);
      if (rows.length < pageSize) break;
      offset += pageSize;
    }

    if (allRows.length === 0) {
      return loadCoursesFromCsv();
    }

    return allRows.map((row, idx) => {
      const scheduleTime = String(
        row["시간표(시간)"] ?? row["시간표(교시)"] ?? ""
      );
      const foreignVal = String(row["원어강의"] ?? "")
        .trim()
        .toUpperCase();
      return {
        id: String(row["순번"] ?? idx + 1),
        code: String(row["학수번호"] ?? ""),
        name: String(row["교과목명"] ?? ""),
        college: String(row["대학(원)"] ?? "기타"),
        department: String(row["학과(부)"] ?? "기타"),
        completionType: String(row["이수구분"] ?? "기타"),
        credits: Number(row["학점"]) || 0,
        method: String(row["수업유형"] ?? "기타"),
        professor: String(row["담당교수"] ?? "미지정"),
        isForeignLanguage: foreignVal !== "" && foreignVal !== "N",
        enrolled: Number(row["수강"]) || 0,
        capacity: Number(row["정원"]) || 0,
        day: extractDay(scheduleTime),
        timeSlot: extractTimeSlot(scheduleTime),
      };
    });
  } catch {
    return loadCoursesFromCsv();
  }
}
