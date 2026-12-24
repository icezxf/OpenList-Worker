import test from "node:test"
import assert from "node:assert/strict"
import { resolveCoverUrl } from "./thumb"

test("resolveCoverUrl versions external proxy URLs but keeps content-addressed thumbs", () => {
  const origin = "https://example.test"
  const proxy = resolveCoverUrl(
    "https://img.example/cover.jpg",
    origin,
    true,
    "2026-12-24T00:00:00.000Z",
  )
  assert.equal(
    proxy,
    `${origin}/api/public/media/proxy?url=${encodeURIComponent("https://img.example/cover.jpg")}&v=2026-12-24T00%3A00%3A00.000Z`,
  )
  const thumb = resolveCoverUrl("thumb:abcd1234", origin, true, "v2")
  assert.equal(thumb, `${origin}/api/public/media/thumb?path=abcd1234`)
})
