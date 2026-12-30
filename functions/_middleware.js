export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // 读取 Cloudflare 后台设置的环境变量 SITE_PASSWORD
  const PASSWORD = env.SITE_PASSWORD || "123456"; // 如果后台没配，默认用 123456
  const COOKIE_NAME = "site_auth";

  // 生成当前北京时间的日期，例如 "2026-12-30"
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
  }).format(new Date());

  // 把“密码 + 今天日期”绑在一起作为通行证（改密码或过北京时间 0 点都会失效）
  const EXPECTED_TOKEN = encodeURIComponent(`${PASSWORD}_${today}`);

  // 1. 检查 Cookie 是否匹配今天的最新密码
  const cookie = request.headers.get("Cookie") || "";
  if (cookie.includes(`${COOKIE_NAME}=${EXPECTED_TOKEN}`)) {
    return next();
  }

  // 2. 处理用户提交的密码表单
  if (request.method === "POST" && url.pathname === "/__login") {
    const formData = await request.formData();
    const inputPwd = formData.get("password") || "";
    if (inputPwd === PASSWORD) {
      return new Response(null, {
        status: 302,
        headers: {
          "Location": "/",
          "Set-Cookie": `${COOKIE_NAME}=${EXPECTED_TOKEN}; Path=/; Max-Age=86400; HttpOnly; SameSite=Lax`,
        },
      });
    }
    return new Response(renderLoginPage("密码错误，请重试"), {
      status: 401,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // 3. 未登录、密码已变更或跨天，返回登录页
  return new Response(renderLoginPage(""), {
    status: 401,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function renderLoginPage(errorMsg) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>访问验证 | Market-board</title>
  <style>
    body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center;
      background:#0b0f19; color:#e5e7eb; font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif; }
    .box { background:#131a2a; border:1px solid #232d42; border-radius:12px; padding:32px; width:320px; text-align:center; }
    h2 { margin:0 0 8px; font-size:20px; }
    p { margin:0 0 20px; font-size:13px; color:#8b95a5; }
    input { width:100%; box-sizing:border-box; padding:10px 12px; border-radius:8px; border:1px solid #232d42;
      background:#0b0f19; color:#e5e7eb; font-size:14px; outline:none; margin-bottom:12px; }
    input:focus { border-color:#f59e0b; }
    button { width:100%; padding:10px; border:none; border-radius:8px; background:#f59e0b; color:#0b0f19;
      font-weight:700; font-size:14px; cursor:pointer; }
    .err { color:#f87171; font-size:13px; margin-bottom:12px; }
  </style>
</head>
<body>
  <form class="box" method="POST" action="/__login">
    <h2>Market-board</h2>
    <p>请输入访问密码查看看板</p>
    ${errorMsg ? `<div class="err">${errorMsg}</div>` : ""}
    <input type="password" name="password" placeholder="输入密码" autofocus required />
    <button type="submit">进入看板</button>
  </form>
</body>
</html>`;
}