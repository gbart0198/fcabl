import { defineConfig } from "vitest/config";
import solid from "vite-plugin-solid";
import path from "path";
import devtools from "solid-devtools/vite";

export default defineConfig({
    plugins: [
        devtools({
            /* features options - all disabled by default */
            autoname: true, // e.g. enable autoname
        }),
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
            },
        },
    },
});
