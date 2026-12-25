export { readSample } from "./review";
export const local = true;
export const init = () => sessionStorage.getItem("persona");
export const media = product => product.image.startsWith("/") ? product.image : "/6.webp";
export function login(persona, fields) {
  if(fields.password !== "MuseDemo2026") throw Error("Check the demo password and try again.");
  sessionStorage.setItem("persona",persona);
  return "ready";
}
export function logout() {
  sessionStorage.removeItem("persona");
  location.replace("/");
}
export function imageIssue(file) {
  if (!file) return "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Choose a JPEG, PNG or WebP image.";
  if (!file.size || file.size > 5 * 1024 * 1024)
    return "Choose a nonempty image up to 5 MiB.";
  return "";
}
export async function upload(purpose, file) {
  const issue = imageIssue(file);
  if (issue) throw Error(issue);
  throw Error("Uploads are unavailable in this design preview.");
}
export const money = (n) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const fields = (e) => Object.fromEntries(new FormData(e.currentTarget));
export function go(path) {
  history.pushState({}, "", "/" + path);
  window.dispatchEvent(new Event("popstate"));
  window.scrollTo(0, 0);
}
export const date = (t) =>
  new Date(t).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const title = (s) =>
  s.slice(0, 1).toUpperCase() + s.slice(1).replaceAll("-", " ");

