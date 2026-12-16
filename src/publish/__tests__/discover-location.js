import { afterEach, expect, test, vi } from "vitest";

const { discoverLocation, getWorkspaceNames } = require("../discover-location.js");

afterEach(() => {
  vi.restoreAllMocks();
});

test("retains checkout-path behavior when the root config is absent", () => {
  expect(
    discoverLocation({
      input: { path: "./packages/cli" },
      repositoryDirectory: "__repo__",
      exists: () => false,
    })
  ).toEqual({ path: "./packages/cli" });
});

test("does not discover workspaces for the checkout root", () => {
  const execFile = vi.fn(() => {
    throw new Error("workspace list is unavailable");
  });

  expect(
    discoverLocation({
      input: { path: "." },
      repositoryDirectory: "__repo__",
      exists: () => true,
      execFile,
    })
  ).toEqual({ path: "." });
  expect(execFile).not.toHaveBeenCalled();
});

test("fails closed when non-root workspace discovery is unavailable", () => {
  const execFile = vi.fn(() => {
    throw new Error("workspace list is unavailable");
  });

  expect(() =>
    discoverLocation({
      input: { path: "./packages/cli" },
      repositoryDirectory: "__repo__",
      exists: () => true,
      execFile,
    })
  ).toThrow("workspace list is unavailable");
  expect(execFile).toHaveBeenCalledOnce();
});

test("discovers exact workspace paths using the released Craft image", () => {
  const execFile = vi.fn(() => '["packages/CLI"]');

  expect(
    discoverLocation({
      input: { path: "./packages/CLI" },
      repositoryDirectory: "__repo__",
      exists: () => true,
      execFile,
    })
  ).toEqual({ path: ".", workspace: "packages/CLI" });
  expect(execFile).toHaveBeenCalledWith(
    "docker",
    expect.arrayContaining(["ghcr.io/getsentry/craft:stable", "workspace", "list"]),
    { encoding: "utf8" }
  );
});

test("fails closed when Craft returns an invalid workspace list", () => {
  const execFile = vi.fn(() => "{}");

  expect(() =>
    getWorkspaceNames({
      repositoryDirectory: "__repo__",
      exists: () => true,
      execFile,
    })
  ).toThrow("Craft workspace discovery returned an invalid workspace list.");
});

test("fails closed when Craft returns no workspace output", () => {
  const execFile = vi.fn(() => "\n");

  expect(() =>
    getWorkspaceNames({
      repositoryDirectory: "__repo__",
      exists: () => true,
      execFile,
    })
  ).toThrow("Craft workspace discovery returned an invalid workspace list.");
});
