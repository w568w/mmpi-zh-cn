import { readable } from "svelte/store";

export type Route =
  | { page: "home" }
  | { page: "test"; questionId: number }
  | { page: "review" }
  | { page: "result" }
  | { page: "data" };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/u, "");
  if (path === "review") return { page: "review" };
  if (path === "result") return { page: "result" };
  if (path === "data") return { page: "data" };
  const match = /^test\/(\d+)$/u.exec(path);
  if (match) return { page: "test", questionId: Number(match[1]) };
  return { page: "home" };
}

export const route = readable<Route>(parseRoute(location.hash), (set) => {
  const update = () => set(parseRoute(location.hash));
  addEventListener("hashchange", update);
  return () => removeEventListener("hashchange", update);
});

export function navigate(target: Route): void {
  const path =
    target.page === "home"
      ? "/"
      : target.page === "test"
        ? `/test/${target.questionId}`
        : `/${target.page}`;
  location.hash = path;
}
