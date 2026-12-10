import { NextRequest, NextResponse } from "next/server";

interface AnalyzeRequestBody {
  scopeName: string;
  totalCourses: number;
  totalEnrolled: number;
  avgEnrollmentRate: number;
  foreignRatio: number;
  foreignCount: number;
  completionBreakdown: { label: string; value: number }[];
  methodBreakdown: { label: string; value: number }[];
  dayBreakdown: { label: string; value: number }[];
  timeBreakdown: { label: string; value: number }[];
  topProfessors: { label: string; value: number }[];
}

export async function POST(req: NextRequest) {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_GENERATIVE_AI_API_KEY 환경변수가 설정되지 않았습니다." },
      { status: 500 }
    );
  }

  try {
    const body = (await req.json()) as AnalyzeRequestBody;

    const prompt = `당신은 대학교 교과목 데이터 분석 전문가입니다. 아래 인천대학교 강의 현황 데이터를 바탕으로 체계적인 마크다운(Markdown) 분석 리포트를 한국어로 작성해주세요.

[분석 대상]
- 범위: ${body.scopeName}
- 총 강좌 수: ${body.totalCourses}개
- 총 수강인원: ${body.totalEnrolled.toLocaleString()}명
- 평균 수강률: ${body.avgEnrollmentRate.toFixed(1)}%
- 원어강의 비율: ${body.foreignRatio.toFixed(1)}% (${body.foreignCount}개)

[이수구분별 강좌 수]
${body.completionBreakdown.map((d) => `- ${d.label}: ${d.value}개`).join("\n")}

[수업방법 유형 분포]
${body.methodBreakdown.map((d) => `- ${d.label}: ${d.value}개`).join("\n")}

[요일별 강좌 수]
${body.dayBreakdown.map((d) => `- ${d.label}: ${d.value}개`).join("\n")}

[시간대별 강좌 수]
${body.timeBreakdown.map((d) => `- ${d.label}: ${d.value}개`).join("\n")}

[담당 교수별 강좌 수 TOP 8]
${body.topProfessors.map((d) => `- ${d.label}: ${d.value}개`).join("\n")}

요구사항:
1. 제목(# ${body.scopeName} 강의 현황 분석 리포트), 핵심 요약, 이수구분 및 수업유형 분석, 시간표 집중도 분석, 운영 제언 섹션으로 구성하세요.
2. 수치를 정확히 인용하고, 실무적인 인사이트를 간결하게 제시하세요.`;

    const modelsToTry = [
      "gemini-3.1-flash-lite-preview",
      "gemini-3.1-flash-lite",
    ];

    let lastError = "";
    for (const model of modelsToTry) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 1500,
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ??
          "분석 결과를 생성하지 못했습니다.";
        return NextResponse.json({ markdown: text, model });
      }

      lastError = await res.text();
      if (res.status !== 404) {
        break;
      }
    }

    return NextResponse.json(
      { error: `Gemini API 호출 실패: ${lastError}` },
      { status: 502 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "분석 중 알 수 없는 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}
