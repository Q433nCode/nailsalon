const json = (res, status, body) => res.status(status).json(body);
const baseUrl = () => (process.env.SUPABASE_URL || "").replace(/\/$/, "");

async function getUser(token) {
  const response = await fetch(`${baseUrl()}/auth/v1/user`, {
    headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  return response.json();
}

export default async function handler(req, res) {
  if (!baseUrl() || !process.env.SUPABASE_ANON_KEY) return json(res, 503, { error: "Booking accounts are not connected yet." });
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return json(res, 401, { error: "Sign in to continue." });
  const user = await getUser(token);
  if (!user?.id) return json(res, 401, { error: "Your session expired. Sign in again." });
  const headers = {
    apikey: process.env.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const endpoint = `${baseUrl()}/rest/v1/bookings`;

  if (req.method === "GET") {
    const result = await fetch(`${endpoint}?select=id,service,booking_date,booking_time,phone,notes,status,created_at&order=booking_date.desc,booking_time.desc`, { headers });
    const body = await result.json().catch(() => []);
    return json(res, result.status, body);
  }

  if (req.method === "POST") {
    const { service, booking_date, booking_time, phone, notes = "" } = req.body || {};
    const allowedServices = ["Manicure", "Pedicure", "Extensions", "Other"];
    if (!allowedServices.includes(service) || !/^\d{4}-\d\d-\d\d$/.test(booking_date || "") || !/^\d\d:\d\d$/.test(booking_time || "") || !String(phone || "").trim()) {
      return json(res, 400, { error: "Choose a service, date, time and phone number." });
    }
    if (booking_date < new Date().toISOString().slice(0, 10)) return json(res, 400, { error: "Choose a date in the future." });
    const date = new Date(`${booking_date}T12:00:00Z`);
    const weekday = date.getUTCDay();
    const time = booking_time.slice(0, 5);
    if (weekday === 0 || time < "09:00" || time > (weekday === 6 ? "14:00" : "17:00")) return json(res, 400, { error: "That time is outside the studio opening hours." });
    const result = await fetch(endpoint, {
      method: "POST",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify({ user_id: user.id, service, booking_date, booking_time, phone: String(phone).trim(), notes: String(notes).trim(), status: "pending" }),
    });
    const body = await result.json().catch(() => ({}));
    if (result.status === 409 || (result.status === 400 && String(body.code) === "23505")) return json(res, 409, { error: "That appointment time has just been requested. Please choose another time." });
    return json(res, result.status, Array.isArray(body) ? body[0] : body);
  }

  if (req.method === "DELETE") {
    const id = req.body?.id;
    if (!/^[0-9a-f-]{36}$/i.test(id || "")) return json(res, 400, { error: "That booking could not be found." });
    const result = await fetch(`${endpoint}?id=eq.${id}&status=eq.pending`, { method: "DELETE", headers });
    if (!result.ok) return json(res, result.status, { error: "Could not cancel the booking." });
    return json(res, 200, { ok: true });
  }

  res.setHeader("Allow", "GET, POST, DELETE");
  return json(res, 405, { error: "Method not allowed." });
}
