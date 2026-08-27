// Guards the admin dashboard and every mutating/sensitive API route.
// Without this, anyone who finds your URL could delete products or read your sales data.
export function requireAdminAuth(req, res, next) {
  const user = process.env.ADMIN_USER;
  const pass = process.env.ADMIN_PASSWORD;
  if (!user || !pass) {
    res.status(503).send("Admin access is not configured. Set ADMIN_USER and ADMIN_PASSWORD in your environment.");
    return;
  }

  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    const sep = decoded.indexOf(":");
    if (sep !== -1 && decoded.slice(0, sep) === user && decoded.slice(sep + 1) === pass) {
      next();
      return;
    }
  }

  res.set("WWW-Authenticate", 'Basic realm="Admin"');
  res.status(401).send("Authentication required");
}
