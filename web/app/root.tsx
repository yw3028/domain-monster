import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "icon", type: "image/png", href: "/favicon-96x96.png", sizes: "96x96" },
  { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
  { rel: "shortcut icon", href: "/favicon.ico" },
  { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
  { rel: "canonical", href: "https://domain.any.monster" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
  },
];

export const meta: Route.MetaFunction = () => [
  { charSet: "utf-8" },
  {
    title:
      "Domain Monster — AI Website Operator for Agents | x402 + Openfort",
  },
  {
    name: "description",
    content:
      "Domain Monster helps humans and agents launch websites: research, domain flow via Namecheap, generation, Cloudflare Pages deployment, plus x402 + Openfort payments.",
  },
  { property: "og:type", content: "website" },
  { property: "og:title", content: "Domain Monster — Agent-Powered Website Launches" },
  {
    property: "og:description",
    content:
      "AI website operator for humans and agents with x402 + Openfort payments, Namecheap domain flow, and Cloudflare Pages deployment.",
  },
  { property: "og:url", content: "https://domain.any.monster" },
  { property: "og:image", content: "https://domain.any.monster/web-app-manifest-512x512.png" },
  { property: "og:image:alt", content: "Domain Monster logo" },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:title", content: "Domain Monster — Agent-Powered Website Launches" },
  {
    name: "twitter:description",
    content:
      "AI website operator for humans and agents with x402 + Openfort payments, Namecheap domain flow, and Cloudflare Pages deployment.",
  },
  { name: "twitter:image", content: "https://domain.any.monster/web-app-manifest-512x512.png" },
];

export default function Root() {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <html lang="en">
      <head>
        <Meta />
        <Links />
        <title>{message}</title>
      </head>
      <body>
        <h1>{message}</h1>
        <p>{details}</p>
        {stack && (
          <pre>
            <code>{stack}</code>
          </pre>
        )}
        <Scripts />
      </body>
    </html>
  );
}
