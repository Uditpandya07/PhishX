import { ROUTES, SITE_URL } from "../site/rooms";

const OFTEN = ["/", "/scanner", "/phyloc", "/cyberpulse", "/intel"];

export default function sitemap() {
  const lastModified = new Date();
  return Object.values(ROUTES)
    .filter((room) => !room.hidden)
    .map(({ id }) => ({
      url: id === "/" ? SITE_URL : SITE_URL + id,
      lastModified,
      changeFrequency: OFTEN.includes(id) ? "weekly" : "monthly",
      priority: id === "/" ? 1 : OFTEN.includes(id) ? 0.9 : 0.6,
    }));
}
