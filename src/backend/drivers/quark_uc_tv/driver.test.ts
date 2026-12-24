import test from "node:test"
import assert from "node:assert/strict"
import { DriverQuarkUcTv } from "./driver"
import { DriverQuarkUcTvAddition } from "./types"

test("Quark TV init returns QR code and persists query_token", async () => {
  const addition: DriverQuarkUcTvAddition = {
    variant: "quark",
    device_id: "device-1",
  }
  const changes: Array<Partial<DriverQuarkUcTvAddition>> = []
  const originalFetch = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input)
    urls.push(url)
    if (url.startsWith("https://open-api-drive.quark.cn/oauth/authorize")) {
      return new Response(
        JSON.stringify({
          status: 200,
          errno: 0,
          qr_data: "QUJD",
          query_token: "query-1",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      )
    }
    return new Response("unexpected", { status: 404 })
  }) as typeof fetch

  try {
    const driver = new DriverQuarkUcTv(addition, async (c) => {
      changes.push(c)
    })
    await assert.rejects(
      () => driver.init(),
      (err: any) =>
        /扫码/.test(err.message) &&
        String(err.statusHtml).includes("data:image/jpeg;base64,QUJD"),
    )
    assert.ok(urls.some((u) => u.includes("/oauth/authorize")))
    assert.equal(addition.query_token, "query-1")
    assert.deepEqual(changes, [{ query_token: "query-1" }])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test("Quark TV exchanges query_token for refresh_token then access_token", async () => {
  const addition: DriverQuarkUcTvAddition = {
    variant: "quark",
    device_id: "device-1",
    query_token: "query-1",
  }
  const changes: Array<Partial<DriverQuarkUcTvAddition>> = []
  const originalFetch = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (
    input: string | URL | Request,
    init?: RequestInit,
  ) => {
    const url = String(input)
    urls.push(url)
    if (url.startsWith("https://open-api-drive.quark.cn/oauth/code")) {
      return new Response(
        JSON.stringify({ status: 200, errno: 0, code: "login-code" }),
        { status: 200, headers: { "content-type": "application/json" } },
      )
    }
    if (url.startsWith("http://api.extscreen.com/quarkdrive/token")) {
      const body = JSON.parse(String(init?.body || "{}"))
      if (body.code !== "login-code") {
        return new Response(
          JSON.stringify({ code: 400, message: "bad code" }),
          { status: 200, headers: { "content-type": "application/json" } },
        )
      }
      return new Response(
        JSON.stringify({
          code: 200,
          message: "ok",
          data: { access_token: "access-1", refresh_token: "refresh-1" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      )
    }
    return new Response("unexpected", { status: 404 })
  }) as typeof fetch

  try {
    const driver = new DriverQuarkUcTv(addition, async (c) => {
      changes.push(c)
    })
    await driver.init()
    assert.ok(urls.some((u) => u.includes("/oauth/code")))
    assert.equal(addition.refresh_token, "refresh-1")
    assert.equal(addition.query_token, "")
    assert.ok(changes.some((c) => c.refresh_token === "refresh-1"))
  } finally {
    globalThis.fetch = originalFetch
  }
})
