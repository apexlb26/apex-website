#!/usr/bin/env node
/*
 * Correct the dead footer links in MongoDB.
 *
 * The footer is CMS data, so these cannot be fixed by a deploy. `shared/content.ts`
 * currently repairs them on read, which keeps the live site correct but leaves the
 * stored data wrong - every editor still sees the broken values in /admin.
 *
 * This makes the same corrections at the source, for both locales. Once it has run
 * and been published, REWRITTEN_HREFS / DROPPED_HREFS / repairFooter in
 * shared/content.ts become a no-op and should be deleted.
 *
 *   MONGODB_URI="mongodb+srv://..." node scripts/fix-footer-links.mjs --dry-run
 *   MONGODB_URI="mongodb+srv://..." node scripts/fix-footer-links.mjs
 *
 * --dry-run prints what would change and writes nothing. Run it first.
 */
import { MongoClient } from "mongodb";

const DRY_RUN = process.argv.includes("--dry-run");
const URI = process.env.MONGODB_URI?.trim();
const DB_NAME = process.env.MONGODB_DB || "apex";

if (!URI) {
  console.error("MONGODB_URI is required. Pass the same connection string Render uses.");
  process.exit(1);
}

/** href -> replacement. See shared/content.ts for why each one moves. */
const REWRITE = new Map([["/#privacy", "/privacy"]]);

/** Links with no destination at all. Removed rather than left silently dead. */
const DROP = new Set(["/#terms", "/#security", "/solutions#cloud"]);

/*
 * The real APEX profiles, replacing the networks' own front pages. Stored
 * canonically: the company page rather than its /posts/ tab, and the Instagram
 * handle without the ?evlk= share token it was copied with.
 */
const SOCIAL = {
  linkedin: "https://www.linkedin.com/company/apexailb/",
  instagram: "https://www.instagram.com/apexlb.tech",
};

/** True for a value that names the network but no account on it. */
function isBareNetworkHome(value, host) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.hostname.replace(/^www\./, "").toLowerCase() === host && url.pathname.replace(/\/+$/, "") === "";
  } catch {
    return false;
  }
}

function fixSocial(social, locale) {
  if (!social) return social;
  const next = { ...social };
  for (const [key, host] of [["linkedin", "linkedin.com"], ["instagram", "instagram.com"]]) {
    if (isBareNetworkHome(social[key], host)) {
      changes.push(`${locale} / social: ${key} ${social[key] || "(empty)"} -> ${SOCIAL[key]}`);
      next[key] = SOCIAL[key];
    }
  }
  return next;
}

const changes = [];

function fixList(list, where) {
  if (!Array.isArray(list)) return list;
  const kept = [];
  for (const link of list) {
    const href = String(link?.href ?? "").trim();
    if (DROP.has(href)) {
      changes.push(`${where}: removed "${link.label}" (${href} - no page behind it)`);
      continue;
    }
    const target = REWRITE.get(href);
    if (target) {
      changes.push(`${where}: "${link.label}" ${href} -> ${target}`);
      kept.push({ ...link, href: target });
      continue;
    }
    kept.push(link);
  }
  return kept;
}

const client = new MongoClient(URI, { serverSelectionTimeoutMS: 10000 });

try {
  await client.connect();
  const content = client.db(DB_NAME).collection("content");

  for (const locale of ["en", "ar"]) {
    const doc = await content.findOne({ _id: locale });
    if (!doc) {
      console.warn(`! no content document for "${locale}" - skipped`);
      continue;
    }
    const footer = doc.data?.footer;
    if (!footer) {
      console.warn(`! "${locale}" has no footer - skipped`);
      continue;
    }

    const before = JSON.stringify({ footer, social: doc.data?.social });
    const repairedSocial = fixSocial(doc.data?.social, locale);
    const repaired = {
      ...footer,
      columns: footer.columns?.map((column) => ({ ...column, links: fixList(column.links, `${locale} / ${column.title}`) })),
      legalLinks: fixList(footer.legalLinks, `${locale} / legal`),
    };

    if (JSON.stringify({ footer: repaired, social: repairedSocial }) === before) {
      console.log(`= ${locale}: already correct`);
      continue;
    }

    if (DRY_RUN) {
      console.log(`~ ${locale}: would update`);
      continue;
    }

    /*
     * Bump the version so an editor with the page open is told their copy is
     * stale rather than silently overwriting this, exactly as a publish does.
     */
    await content.updateOne(
      { _id: locale },
      {
        $set: {
          "data.footer": repaired,
          ...(repairedSocial ? { "data.social": repairedSocial } : {}),
          updatedAt: new Date(),
          updatedBy: "fix-footer-links script",
        },
        $inc: { version: 1 },
      },
    );
    console.log(`* ${locale}: updated`);
  }

  console.log(changes.length ? `\n${changes.length} change(s):` : "\nNothing to change.");
  for (const line of changes) console.log(`  ${line}`);
  if (DRY_RUN && changes.length) console.log("\nDry run - nothing was written. Re-run without --dry-run to apply.");
  if (!DRY_RUN && changes.length) {
    console.log("\nRestart or republish so open pages pick up the new version,");
    console.log("then delete the repairFooter shim in shared/content.ts.");
  }
} finally {
  await client.close();
}
