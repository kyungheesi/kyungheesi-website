const encoder = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false, ["sign"]
  );
  const bytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(value))
  );
  return btoa(String.fromCharCode(...bytes));
}

async function makeToken(secret) {
  const expires = String(Date.now() + 28800000);
  return expires + "." + await sign(expires, secret);
}

async function validToken(request, secret) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const [expires, signature, ...extra] = auth.slice(7).split(".");
  if (!signature || extra.length || !/^\d+$/.test(expires)) return false;
  if (Number(expires) <= Date.now()) return false;
  const expected = await sign(expires, secret);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "");

    try {
      if (path === "/api/consultations" && request.method === "POST") {
        if (!env.DB) {
          return json({error:"데이터베이스 연결 오류"},503);
        }

        const data = await request.json();
        const name = String(data.name || "").trim();
        const phone = String(data.phone || "").trim();
        const partner = String(data.partner || "").trim();

        if (!name || name.length > 40 || !partner || partner.length > 100 ||
            !/^01[016789][ -]?\d{3,4}[ -]?\d{4}$/.test(phone) ||
            data.consent !== true) {
          return json({error:"입력 정보를 확인해 주세요."},400);
        }

        await env.DB.prepare(
          "INSERT INTO consultations (name, phone, partner, consent) VALUES (?, ?, ?, 1)"
        ).bind(name, phone, partner).run();

        return json({ok:true,message:"상담 신청이 접수되었습니다."},201);
      }

      if (path === "/api/admin/login" && request.method === "POST") {
        if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
          return json({error:"관리자 보안 설정이 필요합니다."},503);
        }

        const data = await request.json();

        if (data.password !== env.ADMIN_PASSWORD) {
          return json({error:"관리자 비밀번호가 올바르지 않습니다."},401);
        }

        return json({
          ok:true,
          token:await makeToken(env.SESSION_SECRET)
        });
      }

      if (path === "/api/admin/consultations" && request.method === "GET") {
        if (!env.DB || !env.SESSION_SECRET) {
          return json({error:"관리자 시스템 설정 오류"},503);
        }

        if (!await validToken(request, env.SESSION_SECRET)) {
          return json({error:"로그인이 필요합니다."},401);
        }

        const result = await env.DB.prepare(
          "SELECT id, created_at, name, phone, partner FROM consultations ORDER BY id DESC LIMIT 1000"
        ).all();

        return json({items:result.results || []});
      }

      if (path.startsWith("/api/")) {
        return json({error:"지원하지 않는 요청입니다."},404);
      }

      return env.ASSETS.fetch(request);

    } catch (error) {
      return json({error:"서버 처리 중 오류가 발생했습니다."},500);
    }
  }
};
