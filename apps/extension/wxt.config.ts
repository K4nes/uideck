import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "UIDeck",
    // Pins the unpacked Extension ID to lkmokbkkcljiemdfbfpenakphagjalaa.
    key: "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAtXoXv9DjjxUOBhTGTfcv8O06Qo2Ai4jSWq66MHW+b64cFEAXwWY8Y60tFvADXKqwuBjIk7Jc1E04J+WtvamEglngG7eNd4Sc6cah/rW+aRcC7qdmc3t5q/yO/ys4YD6/qFHtHWZS52GBDezj5RcEv4cfyTGJhFQXGVhPQmvo7Zh7RhBbn50sf054aJF8bcIq5PyI7SsB0jQY4aGk9lG4eVkJ/X+iP1oK1Daf4INbqbKro+eCv5WoCkf0Pg1wdIEh2B1ABI9jswP30ohrRurnN7om3zGEWY4xVJ18gpvOddVAwdPlm8t+Q6VXIH/QuhzddoQLHoecPkh0jbq5bTPCEwIDAQAB",
    description:
      "Clip UI component library homepages straight into your visual UIDeck vault.",
    permissions: ["activeTab", "scripting", "storage"],
    host_permissions: [
      "https://uideck.itsandika.my.id/*",
      "http://localhost:3000/*",
    ],
    externally_connectable: {
      matches: [
        "https://uideck.itsandika.my.id/*",
        "http://localhost:3000/*",
      ],
    },
    action: {
      default_title: "Save to UIDeck",
    },
    icons: {
      16: "icon/16.png",
      32: "icon/32.png",
      48: "icon/48.png",
      128: "icon/128.png",
    },
  },
});
