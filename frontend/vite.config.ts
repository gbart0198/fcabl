import { defineConfig } from "vitest/config";
import solid from "vite-plugin-solid";
import path from "path";
import devtools from "solid-devtools/vite";

export default defineConfig(({ mode }) => ({
    plugins: [
        ...(mode === "development"
            ? [
                  devtools({
                      autoname: true,
                  }),
              ]
            : []),
        solid(),
    ],
    test: {
        environment: "node",
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: "http://localhost:8080",
                changeOrigin: true,
                // The dev proxy is same-origin from the browser's perspective.
                // Strip the browser Origin so the API's production CORS allowlist
                // does not reject LAN or forwarded dev-server hostnames.
                configure: (proxy) => {
                    proxy.on("proxyReq", (proxyReq) => {
                        proxyReq.removeHeader("origin");
                        proxyReq.removeHeader("referer");
                    });
                },
            },
        },
    },
}));
