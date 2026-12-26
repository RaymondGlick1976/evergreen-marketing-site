import type { Config } from "@puckeditor/core";
import { Hero, type HeroProps } from "./blocks/Hero";
import { Services, type ServicesProps } from "./blocks/Services";
import { BeforeAfter, type BeforeAfterProps } from "./blocks/BeforeAfter";
import { Gallery, type GalleryProps } from "./blocks/Gallery";
import { Testimonials, type TestimonialsProps } from "./blocks/Testimonials";
import { ProcessSteps, type ProcessStepsProps } from "./blocks/ProcessSteps";
import { FAQ, type FAQProps } from "./blocks/FAQ";
import { CTABanner, type CTABannerProps } from "./blocks/CTABanner";
import { QuoteForm, type QuoteFormProps } from "./blocks/QuoteForm";
import { Footer, type FooterProps } from "./blocks/Footer";
import { MapSection, type MapSectionProps } from "./blocks/MapSection";
import { ArticleText, type ArticleTextProps } from "./blocks/ArticleText";
import { BlogList, type BlogListProps } from "./blocks/BlogList";
import { Pricing, type PricingProps } from "./blocks/Pricing";
import { SetupWizard, type SetupWizardProps } from "./blocks/SetupWizard";
import { AuditHero, type AuditHeroProps } from "./blocks/AuditHero";
import { CheckLists, type CheckListsProps } from "./blocks/CheckLists";
import { SampleReport, type SampleReportProps } from "./blocks/SampleReport";
import { PostHeader } from "./post-header";
import { imageField } from "./fields";

export type Components = {
  Hero: HeroProps;
  Services: ServicesProps;
  BeforeAfter: BeforeAfterProps;
  Gallery: GalleryProps;
  Testimonials: TestimonialsProps;
  ProcessSteps: ProcessStepsProps;
  FAQ: FAQProps;
  CTABanner: CTABannerProps;
  QuoteForm: QuoteFormProps;
  Footer: FooterProps;
  MapSection: MapSectionProps;
  ArticleText: ArticleTextProps;
  BlogList: BlogListProps;
  Pricing: PricingProps;
  SetupWizard: SetupWizardProps;
  AuditHero: AuditHeroProps;
  CheckLists: CheckListsProps;
  SampleReport: SampleReportProps;
};

export type RootProps = {
  title: string;
  description: string;
  ogImage: string;
  canonicalUrl: string;
  noindex: "no" | "yes";
  localBusinessSchema: "yes" | "no";
};

export const config: Config<{ components: Components; root: RootProps }> = {
  categories: {
    top: { title: "Top of page", components: ["Hero", "AuditHero"] },
    content: { title: "Content", components: ["Services", "BeforeAfter", "Gallery", "Testimonials", "ProcessSteps", "FAQ", "MapSection", "ArticleText", "BlogList", "Pricing", "SetupWizard", "CheckLists", "SampleReport"] },
    conversion: { title: "Conversion", components: ["CTABanner", "QuoteForm"] },
    bottom: { title: "Bottom of page", components: ["Footer"] },
  },
  components: { Hero, Services, BeforeAfter, Gallery, Testimonials, ProcessSteps, FAQ, CTABanner, QuoteForm, Footer, MapSection, ArticleText, BlogList, Pricing, SetupWizard, AuditHero, CheckLists, SampleReport },
  root: {
    fields: {
      title: { type: "text", label: "Page title (browser tab + Google)" },
      description: { type: "textarea", label: "Meta description (about 155 characters)" },
      ogImage: { type: "text", label: "Social share image URL (optional)" },
      canonicalUrl: { type: "text", label: "Canonical URL (blank = this page's own URL)" },
      noindex: {
        type: "radio",
        label: "Hide from Google (noindex)",
        options: [
          { label: "No, show it", value: "no" },
          { label: "Yes, hide it", value: "yes" },
        ],
      },
      localBusinessSchema: {
        type: "radio",
        label: "Add business structured data (LocalBusiness)",
        options: [
          { label: "Yes", value: "yes" },
          { label: "No", value: "no" },
        ],
      },
    },
    defaultProps: { title: "New page", description: "", ogImage: "", canonicalUrl: "", noindex: "no", localBusinessSchema: "yes" },
    render: ({ children }) => <main>{children}</main>,
  },
};

export default config;


export type PostRootProps = {
  title: string;
  description: string;
  excerpt: string;
  date: string;
  author: string;
  featuredImage: string;
  ogImage: string;
  noindex: "no" | "yes";
};

/** Same blocks as pages, but the root holds the blog post details and renders the post header. */
export const postConfig: Config<{ components: Components; root: PostRootProps }> = {
  categories: {
    write: { title: "Write", components: ["ArticleText", "Gallery", "FAQ"] },
    conversion: { title: "Conversion", components: ["CTABanner", "QuoteForm"] },
    more: { title: "More", components: ["Hero", "Services", "BeforeAfter", "Testimonials", "ProcessSteps", "MapSection", "BlogList", "Pricing"] },
    bottom: { title: "Bottom of page", components: ["Footer"] },
  },
  components: config.components,
  root: {
    fields: {
      title: { type: "text", label: "Post title (also the page title on Google)" },
      description: { type: "textarea", label: "Meta description (about 155 characters)" },
      excerpt: { type: "textarea", label: "Short summary shown on the blog list" },
      date: { type: "text", label: "Publish date (YYYY-MM-DD)" },
      author: { type: "text", label: "Author" },
      featuredImage: imageField("Featured image"),
      ogImage: { type: "text", label: "Social share image URL (blank = featured image)" },
      noindex: {
        type: "radio",
        label: "Hide from Google (noindex)",
        options: [
          { label: "No, show it", value: "no" },
          { label: "Yes, hide it", value: "yes" },
        ],
      },
    },
    defaultProps: { title: "", description: "", excerpt: "", date: "", author: "", featuredImage: "", ogImage: "", noindex: "no" },
    render: ({ children, title, author, date, featuredImage }) => <PostHeader title={title} author={author} date={date} featuredImage={featuredImage}>{children}</PostHeader>,
  },
};
