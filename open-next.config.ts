import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // ISR/On-demand revalidation 없이 운영 중 → 캐시 기능 비활성
  incrementalCache: "dummy",
  tagCache: "dummy",
  queue: "dummy",
});
