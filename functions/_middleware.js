const PASSWORD = env.SITE_PASSWORD || "123456";
  const COOKIE_NAME = "site_auth";

  // 生成当前北京时间的日期，例如 "2026-12-30"
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
  }).format(new Date());

  // 把“密码 + 今天日期”绑在一起作为通行证
  const EXPECTED_TOKEN = encodeURIComponent(`${PASSWORD}_${today}`);

  // 1. 检查 Cookie 是否匹配今天的密码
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