import http from "k6/http";
import { check, fail, sleep } from "k6";
import { Counter } from "k6/metrics";

const APP = __ENV.BASE_URL;            // your Next.js staging app
const SB = __ENV.SB_URL;               // your Supabase staging project
const KEY = __ENV.SB_KEY;              // publishable key, never the secret key
const VUS = Number(__ENV.VUS || 50);
const EVENT = "11111111-1111-4111-8111-111111111111";

// Put your REAL addresses here. The script refuses to touch them.
const PRODUCTION = ["events.yourcollege.edu", "your-live-ref.supabase.co"];
if (PRODUCTION.some((p) => (APP + SB).includes(p))) {
  throw new Error("Refusing to run: this is the production system");
}

export const options = {
  setupTimeout: "3m",
  stages: [
    { duration: "15s", target: VUS },  // people arrive
    { duration: "30s", target: VUS },  // everybody is active
    { duration: "5s", target: 0 },     // people leave
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{name:leaderboard}": ["p(95)<800"],
    "http_req_duration{name:submit}": ["p(95)<800"],
    unexpected_replies: ["count==0"],
  },
};

const unexpected = new Counter("unexpected_replies");
const json = (token) => ({
  apikey: KEY,
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

// Runs once, before the test: log in the TEST accounts.
export function setup() {
  const tokens = [];
  for (let i = 1; i <= VUS; i += 10) {
    const batch = [];
    for (let n = i; n < i + 10 && n <= VUS; n++) {
      batch.push(["POST", `${SB}/auth/v1/token?grant_type=password`,
        JSON.stringify({ email: `user${n}@test.local`,
                         password: `test-pass-${n}` }),
        { headers: { apikey: KEY, "Content-Type": "application/json" } }]);
    }
    for (const r of http.batch(batch)) {
      if (r.status !== 200) fail(`login failed: ${r.status} ${r.body}`);
      tokens.push(r.json("access_token"));
    }
  }
  const qs = http.get(`${SB}/rest/v1/questions?select=id`,
                      { headers: json(tokens[0]) }).json();
  return { tokens, questions: qs.map((q) => q.id) };
}

// Runs again and again for every virtual user.
export default function (data) {
  const token = data.tokens[__VU - 1];

  const board = http.get(`${APP}/api/events/${EVENT}/leaderboard`,
                         { tags: { name: "leaderboard" } });
  check(board, { "leaderboard 200": (r) => r.status === 200 });
  sleep(1 + Math.random() * 3);

  const q = data.questions[Math.floor(Math.random() * data.questions.length)];
  const sent = http.post(`${SB}/rest/v1/rpc/submit_answer`,
    JSON.stringify({ p_question: q, p_answer: "load test" }),
    { headers: json(token), tags: { name: "submit" } });
  const ok = check(sent, {
    "submit answered": (r) =>
      r.status === 200 && ["accepted", "already_submitted"].includes(r.json()),
  });
  if (!ok) unexpected.add(1);
  sleep(1 + Math.random() * 3);
}
