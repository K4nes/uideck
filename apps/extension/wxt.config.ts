import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "UIDeck",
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
