import http from "k6/http";
import { check } from "k6";
export const options = { scenarios: { burst: { executor: "per-vu-iterations", vus: Number(__ENV.VUS || 40), iterations: 1 } } };
export default function () {
  const r = http.post(`${__ENV.SB_URL}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: `user${__VU}@test.local`, password: `test-pass-${__VU}` }),
    { headers: { apikey: __ENV.SB_KEY, "Content-Type": "application/json" } });
  check(r, { "login 200": (x) => x.status === 200, "blocked 429": (x) => x.status === 429 });
  if (__VU === 1 || r.status===429 && __VU%7==0) console.log(r.status, r.body.slice(0,160));
}
