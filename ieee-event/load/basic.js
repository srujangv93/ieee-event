import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 10,            // 10 virtual users
  duration: "30s",    // each one loops for 30 seconds
  thresholds: {
    http_req_failed: ["rate<0.01"],    // fewer than 1% may fail
    http_req_duration: ["p(95)<500"],  // 95% must finish within 500 ms
  },
};

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/api/health`);
  check(res, { "status is 200": (r) => r.status === 200 });
  sleep(1);           // a human pauses between clicks
}
