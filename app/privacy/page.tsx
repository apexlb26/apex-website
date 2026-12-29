import type { Metadata } from "next";
import AP_Header from "@/app/components/AP_Header";
import AP_Footer from "@/app/components/AP_Footer";
import AP_PageStructuredData from "@/app/components/AP_PageStructuredData";
import AP_CookiePreferences from "@/app/components/AP_CookiePreferences";
import { getCmsContent } from "@/shared/content";
import { BUSINESS_LOCALITY, buildPageMetadata } from "@/shared/seo";

/*
 * Written from what the code actually does, not from a template: every claim
 * below is traceable to a route handler or a component in this repo.
 *
 *   contact form      app/api/contact/route.ts   -> submissions, kind "contact"
 *   newsletter        app/api/subscribe/route.ts -> submissions, kind "subscribe"
 *   job applications  app/api/apply/route.ts     -> submissions, kind "application"
 *   consent + GTM     shared/analytics.ts, app/layout.tsx
 *   admin session     shared/auth.ts
 *
 * Two things are deliberately left as the operator's to state, because the code
 * cannot answer them: the registered legal entity, and how long submissions are
 * kept. Both are marked below. This page needs a legal review before it is
 * treated as a published policy.
 */

const title = "Privacy Policy";
const description =
  "How APEX collects, uses, and stores personal information submitted through apexlb.tech - contact enquiries, newsletter signups, job applications, and analytics cookies.";

export const metadata: Metadata = buildPageMetadata({ title, description, path: "/privacy" });
export const dynamic = "force-dynamic";

const UPDATED = "29 December 2026";
const CONTACT_EMAIL = "info@apexlb.tech";

type Section = { heading: string; paragraphs?: string[]; bullets?: string[] };

const sections: Section[] = [
  {
    heading: "Who this covers",
    paragraphs: [
      `This policy covers apexlb.tech and the forms on it. APEX is based in ${BUSINESS_LOCALITY}, Lebanon. For any question about this policy, or to ask us to delete information you have sent us, write to ${CONTACT_EMAIL}.`,
    ],
  },
  {
    heading: "What we collect, and when",
    paragraphs: [
      "We only collect information you type into a form. We do not buy data about you, and we do not ask for anything we do not need in order to reply.",
    ],
    bullets: [
      "Contact enquiries - your name, email address, company, and the message you write.",
      "Newsletter signups - your email address, and nothing else.",
      "Job applications - your name, email address, phone number, location, the role you are applying for, a link to a profile or portfolio if you give one, your cover note, and the CV file you attach.",
    ],
  },
  {
    heading: "What we do with it",
    paragraphs: [
      "Enquiries and applications are stored in our database and sent to the APEX inbox so a person can read and answer them. Newsletter addresses are stored so we can send updates about our work; every email we send includes a way to unsubscribe.",
      "We do not sell your information, and we do not share it with anyone for their own marketing. Your details are used to answer you, and for nothing else.",
    ],
  },
  {
    heading: "Where it is stored",
    paragraphs: [
      "The website runs on Render and its database is MongoDB Atlas. Submissions, including any CV you attach, are held in that database. Notification emails are delivered through our email provider. These providers process the information on our instructions in order to run the site.",
      /*
       * No retention period is stated because the code cannot know one and
       * inventing a number would be a commitment APEX has not made. What is
       * written here is true of current practice and gives the reader a real
       * remedy. Replace it with a specific period at legal review.
       */
      `We keep an enquiry or an application for as long as we need it to answer you or to consider you for a role, and remove it once it no longer serves that purpose. A newsletter address is kept until you unsubscribe. You can ask us to delete anything you have sent us at any time, by writing to ${CONTACT_EMAIL}.`,
    ],
  },
  {
    heading: "Cookies and measurement",
    paragraphs: [
      "The site uses Google Tag Manager to understand how pages are used. Analytics and advertising cookies are switched off until you accept them - that is what the banner on your first visit is asking. If you do nothing, or choose Decline, they stay off.",
      "Your choice is remembered in a cookie named apex_consent for six months. You can change it at any time using the link below, and declining does not limit any part of the site.",
      "A separate cookie holds the login session for staff using the APEX admin, and is only ever set after an administrator signs in.",
    ],
  },
  {
    heading: "Your choices",
    paragraphs: [
      `You can ask us what we hold about you, ask us to correct it, or ask us to delete it, by writing to ${CONTACT_EMAIL}. You can unsubscribe from the newsletter from any email we send. You can withdraw or change your cookie consent at any time using the link below.`,
    ],
  },
  {
    heading: "Changes to this policy",
    paragraphs: [
      `If this policy changes we will update the date at the top of this page. It was last updated on ${UPDATED}.`,
    ],
  },
];

export default async function PrivacyPage() {
  const { data } = await getCmsContent("en");

  return (
    <>
      <AP_PageStructuredData name={title} description={description} path="/privacy" />
      <AP_Header labels={data.meta.labels} cta={data.meta.headerCta ?? ""} logo={data.meta.logo} logoAlt={data.meta.logoAlt} nav={data.nav} activePath="/privacy" />
      <main className="bg-white text-hx-ink">
        <section className="mx-auto w-[min(880px,88%)] py-[clamp(3rem,8vw,7rem)]">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-hx-cyanInk">APEX</span>
          <h1 className="mt-3 text-[clamp(34px,5.5vw,58px)] font-bold leading-[1.05] tracking-[-0.045em]">{title}</h1>
          <p className="mt-5 max-w-[720px] text-[clamp(14px,1.6vw,17px)] leading-[1.7] text-hx-copy">
            What we collect when you use this site, why, and what you can ask us to do about it.
          </p>
          <p className="mt-3 text-[12px] text-hx-muted">Last updated {UPDATED}</p>

          <div className="mt-10 divide-y divide-hx-line border-y border-hx-line">
            {sections.map((section) => (
              <article key={section.heading} className="py-7">
                <h2 className="text-[clamp(17px,1.9vw,21px)] font-bold leading-[1.3] tracking-[-0.02em]">{section.heading}</h2>
                {section.paragraphs?.map((text) => (
                  <p key={text} className="mt-3 max-w-[760px] text-[14px] leading-[1.75] text-hx-copy">{text}</p>
                ))}
                {section.bullets ? (
                  <ul className="mt-4 flex list-none flex-col gap-2.5 p-0">
                    {section.bullets.map((item) => (
                      <li key={item} className="flex max-w-[760px] gap-3 text-[14px] leading-[1.7] text-hx-copy">
                        <span aria-hidden="true" className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-hx-cyan" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>

          <div className="mt-8 text-[13px] text-hx-copy">
            <AP_CookiePreferences />
          </div>
        </section>
      </main>
      <AP_Footer labels={data.meta.labels} logo={data.meta.logo} logoAlt={data.meta.logoAlt} nav={data.nav} content={data.footer} social={data.social} />
    </>
  );
}
