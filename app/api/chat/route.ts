import { NextRequest, NextResponse } from "next/server";

interface ChatCourseSample {
  code: string;
  name: string;
  college: string;
  department: string;
  completionType: string;
  credits: number;
  method: string;
  professor: string;
  day: string;
  timeSlot: string;
  enrolled: number;
  capacity: number;
}

interface ChatRequestBody {
  question: string;
  scopeName: string;
  totalCourses: number;
  sampleCourses: ChatCourseSample[];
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
    const body = (await req.json()) as ChatRequestBody;

    const courseLines = body.sampleCourses
      .slice(0, 60)
      .map(
        (c) =>
          `[${c.code}] ${c.name} | ${c.department} | ${c.completionType} | ${c.credits}학점 | ${c.method} | ${c.professor} | ${c.day} ${c.timeSlot} | ${c.enrolled}/${c.capacity}명`
      )
      .join("\n");

    const prompt = `당신은 인천대학교 수강신청·시간표 도우미 AI입니다.
현재 사용자가 보고 있는 범위는 "${body.scopeName}"(총 ${body.totalCourses}개 강좌)입니다.
아래 제공된 실제 강좌 목록 샘플을 참고하여 사용자의 질문에 친절하고 정확하게 한국어로 답변하세요.

[강좌 목록]
${courseLines}

[사용자 질문]
${body.question}`;

    const modelsToTry = [
      "gemini-3.1-flash-lite-preview",
      "gemini-3.1-flash-lite",
    ];

    let lastError = "";
    for (const model of modelsToTry) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.5,
                maxOutputTokens: 800,
              },
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const answer =
            data?.candidates?.[0]?.content?.parts?.[0]?.text ??
            "답변을 생성하지 못했습니다.";
          return NextResponse.json({ answer });
        }
        lastError = await res.text();
        if (res.status !== 404) break;
      } finally {
        clearTimeout(timer);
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
            : "챗봇 응답 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}
