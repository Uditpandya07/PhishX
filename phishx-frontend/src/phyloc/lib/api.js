import { API_URL } from "../../apiUrl";

// The keys the rest of PhishX uses, so signing in to one signs you in to the other.
export const tokenStore = {
  get: () => sessionStorage.getItem("token") || localStorage.getItem("phishx_token") || "",
  set(token) {
    sessionStorage.setItem("token", token);
    localStorage.setItem("phishx_token", token);
  },
  clear() {
    sessionStorage.removeItem("token");
    localStorage.removeItem("phishx_token");
  },
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    // PhishX answers 401 without a token and 403 when the token has run out.
    this.signedOut = status === 401 || (status === 403 && message.startsWith("Could not validate credentials"));
  }
}

async function send(path, { method = "GET", body, accept } = {}) {
  const token = tokenStore.get();
  const isForm = body instanceof URLSearchParams;
  let response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      credentials: "include",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(accept ? { Accept: accept } : {}),
      },
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Phyloc's server did not answer. Check your connection, then try again.", 0);
  }

  if (!response.ok) {
    throw new ApiError(await readError(response), response.status);
  }
  return response;
}

async function readError(response) {
  if (response.status === 429) {
    return "Too many requests in the last minute. Wait a moment, then try again.";
  }
  const { detail } = await response.json().catch(() => ({}));
  // Validation errors arrive as a list, everything else as a sentence.
  const message = Array.isArray(detail) ? detail[0]?.msg : detail;
  return message || `The server answered with an error (${response.status}).`;
}

export async function request(path, options) {
  const response = await send(path, options);
  return response.json();
}

// Runs one check and calls onSource as each source answers. Resolves with the finished lookup.
export async function streamLookup({ email, fresh, onSource }) {
  const response = await send("/phyloc/lookups", { method: "POST", body: { email, fresh }, accept: "application/x-ndjson" });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let lookup = null;

  const handle = (line) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "source") onSource(event.component);
    if (event.type === "result") lookup = event.lookup;
    if (event.type === "error") throw new ApiError(event.error, 500);
  };

  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    lines.forEach(handle);
    if (done) break;
  }
  handle(buffer);

  if (!lookup) throw new ApiError("The check stopped before it finished. Try it again.", 0);
  return lookup;
}
