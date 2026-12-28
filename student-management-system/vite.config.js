import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// React plugin JSX ko sahi compile karta hai (warna "React is not defined" aur blank page)
export default defineConfig({
  plugins: [react()],
});
