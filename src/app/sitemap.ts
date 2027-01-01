import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/linktools", "/textarts", "/haulingfees", "/api", "/about"].map((path) => ({ url: SITE_URL + path }));
}
