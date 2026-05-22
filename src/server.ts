import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request) {
    try {
      const { default: handler } = await import("@tanstack/react-start/server-entry");
      return await handler.fetch(request);
    } catch (error) {
      console.error(error);
      return brandedErrorResponse();
    }
  },
};
