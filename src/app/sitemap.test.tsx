import { describe, expect, test } from "vitest";
import sitemap from "./sitemap";

const ORIGIN = "https://systemdesignbits.vercel.app";

const PATHS = [
  "/",
  "/case-studies",
  "/walkthrough",
  "/frontend",
  "/linkedin-skills",
  "/interview-qa",
  "/interview-qa/call-apply-bind",
  "/interview-qa/closures",
  "/interview-qa/deep-vs-shallow-copy",
  "/interview-qa/event-loop",
  "/interview-qa/set",
  "/interview-qa/map",
  "/interview-qa/weakmap",
  "/interview-qa/weakset",
  "/interview-qa/pass-by-value",
  "/interview-qa/reference-equality",
  "/interview-qa/promise-methods",
  "/interview-qa/create-objects",
  "/interview-qa/property-descriptors",
  "/interview-qa/generators",
  "/interview-qa/prototypal-inheritance",
  "/code-review-assessment/leave-desk",
  "/about",
  "/concepts/request-lifecycle",
  "/concepts/architectural-styles",
  "/concepts/horizontal-vs-vertical-scaling",
  "/concepts/latency-throughput-availability",
  "/concepts/cap-theorem",
  "/concepts/load-balancing",
  "/concepts/requirements-and-estimation",
  "/concepts/caching-strategies",
  "/concepts/content-delivery-networks",
  "/concepts/communication-patterns",
  "/concepts/api-design",
  "/concepts/rate-limiting",
  "/concepts/relational-vs-nosql",
  "/concepts/database-sharding-partitioning",
  "/concepts/scaling-a-photo-app",
  "/concepts/backend-around-one-message",
];

describe("sitemap", () => {
  test("lists every public URL once; the home entry carries the trailing slash of its canonical", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect([...urls].sort()).toEqual(PATHS.map((path) => `${ORIGIN}${path}`).sort());
  });
});
