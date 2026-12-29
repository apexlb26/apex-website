import { cache } from "react";
import type { Locale, SiteContent, CmsEnvelope } from "@/shared/types";
import en from "./en.json";
import ar from "./ar.json";

/*
 * MongoDB is the source of truth. The JSON imported here is only a floor: if
 * the database is unreachable the public site keeps rendering the last shipped
 * snapshot instead of erroring. Nothing writes to these files any more.
 */
const fallbackContent: Record<Locale, SiteContent> = {
  en: en as unknown as SiteContent,
  ar: ar as unknown as SiteContent,
};

export function normalizeLocale(value?: string | null): Locale {
  return value?.toLowerCase() === "ar" ? "ar" : "en";
}

/** The bundled snapshot. Used as the fallback, never as the primary read. */
export function getContent(locale: Locale = "en"): SiteContent {
  return fallbackContent[locale] ?? fallbackContent.en;
}

/*
 * Read straight from MongoDB on every request so a published change is visible
 * at once - there is no TTL to wait out. React's `cache` collapses the repeated
 * calls within a single render (the layout and the screen both ask for it) into
 * one database round trip.
 */
/*
 * Repair nav links that point at a section which does not exist.
 *
 * The nav is CMS data, and it currently carries "/#products", "/#blogs" and
 * "/#careers". Those are standalone pages, not sections of the home page, so
 * the browser lands on "/" and appears to do nothing. Anything that IS a home
 * page section - solutions, industries, case-studies, method - is left alone,
 * so a genuine in-page link still scrolls.
 *
 * This is a shim over bad data. Correct the three Href values in the CMS and
 * it becomes a no-op that can be deleted.
 */
const HOME_SECTION_IDS = new Set(["hero", "top", "about", "solutions", "industries", "case-studies", "method"]);
const STANDALONE_PAGES = new Set(["products", "blogs", "careers"]);

/*
 * The same problem in the footer, where it is worse: these are the legal links,
 * and three of them pointed at sections that have never existed.
 *
 *   /#privacy -> /privacy, which is now a real page
 *
 * DROPPED_HREFS are links with nowhere to go at all. A link that silently does
 * nothing is worse than no link, so they are removed until something real exists
 * to point at:
 *
 *   /#terms, /#security   no page behind either one
 *   /solutions#cloud      there is no "cloud" anchor on any page. AP_Solutions
 *                         renders content.pageItems whenever that list is
 *                         populated, and it has no cloud entry - so the whole of
 *                         content.items, "Cloud Solutions" included, is content
 *                         nothing renders. Reinstate this link if and when Cloud
 *                         becomes a capability on the solutions page.
 *
 * /#about and /#contact are deliberately NOT here. Both now resolve - the about
 * section is rendered on the home page, and the footer turns a contact href into
 * the modal trigger - so they need no repair.
 *
 * All of this is a shim over CMS data. scripts/fix-footer-links.mjs makes the
 * same corrections in MongoDB; once it has run, this becomes a no-op and the
 * whole block can be deleted.
 */
const REWRITTEN_HREFS = new Map([["/#privacy", "/privacy"]]);
const DROPPED_HREFS = new Set(["/#terms", "/#security", "/solutions#cloud"]);

function repairNav<T extends SiteContent>(data: T): T {
  if (!Array.isArray(data?.nav)) return data;
  let changed = false;
  const nav = data.nav.map((item) => {
    const match = /^\/#([a-z0-9-]+)$/.exec(item.href ?? "");
    const slug = match?.[1];
    if (!slug || HOME_SECTION_IDS.has(slug) || !STANDALONE_PAGES.has(slug)) return item;
    changed = true;
    return { ...item, href: `/${slug}` };
  });
  return changed ? { ...data, nav } : data;
}

type FooterLink = { label: string; href: string };

/** Rewrite what has somewhere better to go; drop what has nowhere at all. */
function repairLinkList(links: FooterLink[] | undefined) {
  return (links ?? [])
    .filter((link) => !DROPPED_HREFS.has(link.href?.trim()))
    .map((link) => {
      const target = REWRITTEN_HREFS.get(link.href?.trim());
      return target ? { ...link, href: target } : link;
    });
}

function repairFooter<T extends SiteContent>(data: T): T {
  const footer = data?.footer;
  if (!footer) return data;
  return {
    ...data,
    footer: {
      ...footer,
      columns: footer.columns?.map((column) => ({ ...column, links: repairLinkList(column.links) })),
      legalLinks: repairLinkList(footer.legalLinks),
    },
  };
}

export const getCmsContent = cache(async (locale: Locale = "en"): Promise<CmsEnvelope<SiteContent>> => {
  try {
    // Imported lazily so the fallback path stays usable anywhere the Node
    // built-ins the driver needs are not available.
    const { getContent: readFromStore } = await import("@/shared/store");
    const data = await readFromStore(locale);
    return { data: repairFooter(repairNav(data)), locale, source: "cms" };
  } catch (error) {
    console.error("Live content read failed; serving the bundled snapshot:", error);
    return { data: repairFooter(repairNav(getContent(locale))), locale, source: "fallback-json" };
  }
});
