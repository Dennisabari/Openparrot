import test from "node:test";
import assert from "node:assert/strict";
import { dispatch } from "../src/desktop.js";

const record = (...args) => args;
const env = { DISPLAY: ":42" };
for (const platform of ["win32", "linux", "darwin"]) {
  test(platform + " keeps typed text out of executable code", async () => {
    const value = "--help; $(echo test) +^{ENTER} '中文'";
    const action = { op: "type", value };
    const [, args, options] = await dispatch(action, platform, env, record);
    if (platform === "win32") {
      assert.deepEqual(JSON.parse(options.env.PARROT_INPUT), action);
      assert.ok(!args.join(" ").includes(value));
    } else {
      assert.deepEqual(args.slice(-2), ["--", value]);
    }
  });
  test(platform + " supports capture, click and key operations", async () => {
    for (const action of [
      { op: "screen", path: "test folder/shot.png" },
      { op: "point", x: 30, y: 50 },
      { op: "key", key: "Enter" },
    ]) {
      const [exe, args, options] = await dispatch(
        action,
        platform,
        env,
        record,
      );
      if (platform === "win32") {
        assert.match(exe, /powershell.exe$/);
        assert.deepEqual(JSON.parse(options.env.PARROT_INPUT), action);
      } else if (action.op === "screen") assert.equal(args.at(-1), action.path);
      else if (platform === "linux")
        assert.deepEqual(
          args,
          action.op === "key"
            ? ["key", "Return"]
            : ["mousemove", "30", "50", "click", "1"],
        );
      else assert.match(args[1], /click at \{30, 50\}|key code 36/);
    }
  });
}

test("Linux refuses Wayland and missing display before dispatch", async () => {
  for (const environment of [
    {},
    { DISPLAY: ":1", WAYLAND_DISPLAY: "wayland-0" },
  ])
    await assert.rejects(
      dispatch({ op: "screen" }, "linux", environment, assert.fail),
      /X11/,
    );
});
