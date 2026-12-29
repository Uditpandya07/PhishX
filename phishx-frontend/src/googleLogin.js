import { API_URL } from "./apiUrl";

/*
 * Google login for every part of PhishX.
 *
 * The server keeps a login in a cookie, but it has another address than this website, so browsers that block
 * third-party cookies never send that cookie back. The server therefore also returns a short-lived code after the #.
 * The code only works together with a secret that stays in this tab.
 */
const SECRET = "phishx_google_secret";
const LOGIN = `${API_URL}/api/v1/auth/google/login`;
const text = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const googleURL = () => LOGIN;

/* Use as onClick on a link to googleURL(), or call it without an event. */
export async function startGoogle(event) {
  if (event && (event.ctrlKey || event.metaKey || event.shiftKey)) return;
  event?.preventDefault();
  let query = "";
  try {
    const secret = text(crypto.getRandomValues(new Uint8Array(32)));
    query = `?challenge=${text(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)))}`;
    sessionStorage.setItem(SECRET, secret);
  } catch {
    query = ""; // Without browser storage only the cookie is left.
  }
  window.location.href = LOGIN + query;
}

/* Finishes a login that has just come back from Google. Answers null when there is none, otherwise whether it worked. */
export async function finishGoogle() {
  const code = /^#google=([\w.-]+)$/.exec(window.location.hash)?.[1];
  if (!code) return null;
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  try {
    const verifier = sessionStorage.getItem(SECRET);
    sessionStorage.removeItem(SECRET);
    if (!verifier) return false;
    const response = await fetch(`${API_URL}/api/v1/auth/google/finish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, verifier }),
    });
    if (!response.ok) return false;
    const { access_token: token } = await response.json();
    sessionStorage.setItem("token", token);
    localStorage.setItem("phishx_token", token);
    return true;
  } catch {
    return false;
  }
}
