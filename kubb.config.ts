import { defineConfig } from "@kubb/core";
import { pluginClient } from "@kubb/plugin-client";
import { pluginOas } from "@kubb/plugin-oas";
import { pluginReactQuery } from "@kubb/plugin-react-query";
import { pluginTs } from "@kubb/plugin-ts";

export default defineConfig({
  input: {
    path: "./packages/api/openapi.yaml",
  },
  output: {
    path: "./packages/api/src/gen",
    clean: true,
  },
  plugins: [
    pluginOas({
      generators: [],
    }),
    pluginTs(),
    pluginClient({
      client: "axios",
    }),
    pluginReactQuery(),
  ],
});
