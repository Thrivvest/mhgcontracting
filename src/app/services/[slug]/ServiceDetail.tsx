"use client";
import { serviceNode } from "@/lib/schema";

import Link from "next/link";
import Image from "next/image";
import LineReveal from "@/components/animations/LineReveal";
import FadeIn from "@/components/animations/FadeIn";
import { type Service, getProjectsByType, type ServiceType, services } from "@/lib/data";
import { getAreaPagesByService } from "@/lib/area-pages-data";
import { company } from "@/lib/constants";
import LeadForm from "@/components/sections/LeadForm";
import SourcesList from "@/components/sections/SourcesList";
import { citedSources } from "@/lib/citations";
import HeroActions from "@/components/sections/HeroActions";

const PROJECT_TYPE_MAP: Record<string, string> = {
  "kitchen-renovations": "Kitchen Renovation",
  "bathroom-renovations": "Bathroom Renovation",
  "basement-finishing": "Basement Finishing",
  "full-home-renovations": "Full Home Renovation",
  additions: "Addition",
  "new-construction": "New Construction",
  "general-contracting": "Other",
};

const SERVICE_TYPE_MAP: Record<string, ServiceType> = {
  "general-contracting": "full-renovation",
  "kitchen-renovations": "kitchen",
  "bathroom-renovations": "bathroom",
  "basement-finishing": "basement",
  "full-home-renovations": "full-renovation",
  "additions": "addition",
  "new-construction": "new-construction",
};

interface ServiceDetailProps {
  service: Service;
}

export default function ServiceDetail({ service }: ServiceDetailProps) {
  const serviceType = SERVICE_TYPE_MAP[service.slug];
  const relatedProjects = serviceType ? getProjectsByType(serviceType).slice(0, 3) : [];

  // Other services for cross-linking
  const otherServices = services.filter((s) => s.id !== service.id).slice(0, 3);

  // City pages for this service (drives internal linking → SEO)
  const areaPages = getAreaPagesByService(service.slug);

  return (
    <main>
      {/* JSON-LD Service + FAQPage Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            serviceNode({
              name: service.name,
              path: `/services/${service.slug}`,
              description: service.description,
            }),
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: service.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: { "@type": "Answer", text: faq.answer },
              })),
            },
          ]),
        }}
      />
      {/* Hero */}
      <section className="relative flex items-end pt-28 pb-12 md:min-h-screen md:items-center md:pt-20 md:pb-0 px-6 lg:px-10 overflow-hidden">
        <div className="absolute inset-0">
          <Image src={`/images/services/${serviceType || 'kitchen'}-hero.jpg`} alt={service.name} fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-black/50" />
        </div>
        <div className="relative z-10 max-w-[1400px] mx-auto">
          <FadeIn>
            <Link href="/services" className="inline-flex items-center gap-2 font-body text-white/40 text-sm hover:text-white/70 transition-colors mb-8 block">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              All Services
            </Link>
          </FadeIn>
          <LineReveal trigger="load" delay={0.3}>
            <h1 className="font-heading text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.05]">{service.h1 ?? service.name}</h1>
          </LineReveal>
          <FadeIn delay={0.6}>
            <p className="font-body text-white/80 text-lg md:text-xl mt-4 md:mt-6 max-w-xl leading-relaxed">{service.shortDescription}</p>
            <HeroActions />
          </FadeIn>
        </div>
      </section>

      {/* Description + Image */}
      <section className="py-24 md:py-32 px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div>
              <FadeIn>
                <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary mb-6">{service.headings?.overview ?? "Overview"}</h2>
                <p className="font-body text-text-secondary text-lg leading-relaxed">{service.description}</p>
                {service.costGuideSlug && (
                  <Link
                    href={`/blog/${service.costGuideSlug}`}
                    className="inline-flex items-center gap-2 mt-6 font-body text-primary font-semibold text-base hover:gap-3 transition-all"
                  >
                    {service.costGuideLabel ?? "See cost details"}
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </Link>
                )}
              </FadeIn>
            </div>
            <FadeIn delay={0.2}>
              <div className="aspect-[4/3] rounded-lg overflow-hidden relative">
                <Image src={`/images/services/${serviceType || 'kitchen'}-hero.jpg`} alt={service.name} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Scope of Work */}
      <section className="py-24 md:py-32 px-6 lg:px-10 bg-background-alt">
        <div className="max-w-[1400px] mx-auto">
          <LineReveal className="mb-12">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary">{service.headings?.scope ?? "What's Included"}</h2>
          </LineReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {service.scopeItems.map((item, index) => (
              <FadeIn key={item} delay={Math.min(index * 0.06, 0.4)}>
                <div className="flex items-start gap-4 p-5 bg-white rounded-lg border border-border">
                  <div className="w-8 h-8 rounded-md bg-primary/5 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2D3380" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </div>
                  <span className="font-body text-text-primary text-sm leading-relaxed">{item}</span>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Local detail sections (cost, permits, town facts) */}
      {service.sections && service.sections.length > 0 && (
        <section className="pt-10 md:pt-14 px-6 lg:px-10">
          <div className="blog-content max-w-[800px] mx-auto font-body text-lg leading-relaxed text-text-secondary">
            {service.sections.map((s) => (
              <div key={s.heading}>
                <h2>{s.heading}</h2>
                <div dangerouslySetInnerHTML={{ __html: s.html }} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Own project photos (alt text describes what the photo shows) */}
      {service.gallery && (
        <section className="pt-16 px-6 lg:px-10">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary mb-3">{service.gallery.heading}</h2>
            <p className="font-body text-text-secondary text-base mb-8">{service.gallery.intro}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {service.gallery.items.map((item) => (
                <Link key={item.src} href={item.href} className="block group">
                  <div className="aspect-[3/4] rounded-lg overflow-hidden relative">
                    <Image src={item.src} alt={item.alt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQs */}
      {service.faqs.length > 0 && (
        <section className="py-24 md:py-32 px-6 lg:px-10">
          <div className="max-w-[800px] mx-auto">
            <LineReveal className="mb-12">
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary">{service.headings?.faqs ?? "Frequently Asked Questions"}</h2>
            </LineReveal>
            <div className="space-y-6">
              {service.faqs.map((faq, index) => (
                <FadeIn key={index} delay={index * 0.1}>
                  <div className="border-b border-border pb-6">
                    <h3 className="font-heading text-lg font-semibold text-text-primary mb-3">{faq.question}</h3>
                    <p className="font-body text-text-secondary text-base leading-relaxed">{faq.answer}</p>
                  </div>
                </FadeIn>
              ))}
            </div>
            <SourcesList sources={citedSources(service.description, ...(service.sections ?? []).map((s) => s.html), ...service.faqs.map((f) => f.answer))} />
          </div>
        </section>
      )}

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <section className="py-24 md:py-32 px-6 lg:px-10 bg-background-alt">
          <div className="max-w-[1400px] mx-auto">
            <LineReveal className="mb-12">
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary">{service.name} Projects</h2>
            </LineReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProjects.map((project, i) => (
                <FadeIn key={project.id} delay={i * 0.1}>
                  <Link href={`/portfolio/${project.slug}`} className="block group">
                    <div className="aspect-[4/3] rounded-lg overflow-hidden mb-4 relative">
                      <Image src={project.imagePath} alt={project.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    </div>
                    <h3 className="font-heading text-lg font-semibold text-text-primary group-hover:text-primary transition-colors">{project.title}</h3>
                    <p className="font-body text-text-secondary text-sm mt-1">{project.shortDescription}</p>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Areas We Serve */}
      {areaPages.length > 0 && (
        <section className="py-24 md:py-32 px-6 lg:px-10 bg-background-alt">
          <div className="max-w-[1400px] mx-auto">
            <LineReveal className="mb-6">
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary">
                {service.name} by City
              </h2>
            </LineReveal>
            <FadeIn>
              <p className="font-body text-text-secondary text-lg mb-12 max-w-2xl">
                MHG Contracting delivers {service.name.toLowerCase()} across Central New Jersey and Bucks County, PA. Explore our service area pages for details specific to your town.
              </p>
            </FadeIn>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {areaPages.map((page, i) => (
                <FadeIn key={`${page.serviceSlug}-${page.citySlug}`} delay={Math.min(i * 0.04, 0.4)}>
                  <Link
                    href={`/services/${page.serviceSlug}/${page.citySlug}`}
                    className="group flex items-center justify-between px-5 py-4 bg-white border border-border hover:border-primary hover:shadow-sm transition-all duration-200"
                  >
                    <span className="font-body text-sm font-medium text-text-primary group-hover:text-primary transition-colors">
                      {service.name} in {page.cityName}, {page.state}
                    </span>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-text-secondary group-hover:text-primary transition-colors">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Other Services */}
      <section className="py-24 md:py-32 px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          <LineReveal className="mb-12">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-primary">Other Services</h2>
          </LineReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {otherServices.map((other, i) => (
              <FadeIn key={other.id} delay={i * 0.1}>
                <Link href={`/services/${other.slug}`} className="block group p-6 rounded-lg border border-border bg-white hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                  <h3 className="font-heading text-xl font-semibold text-text-primary mb-2 group-hover:text-primary transition-colors">{other.name}</h3>
                  <p className="font-body text-text-secondary text-sm leading-relaxed">{other.shortDescription}</p>
                </Link>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Lead form */}
      <section id="estimate" className="scroll-mt-20 py-20 md:py-28 px-6 lg:px-10 bg-[#F7F6F4]">
        <div className="max-w-[720px] mx-auto">
          <FadeIn>
            <LeadForm
              source={`mhgcon.com /services/${service.slug} embed`}
              defaultProjectType={PROJECT_TYPE_MAP[service.slug] ?? ""}
              heading={`Get a Free ${service.name.replace(/s$/, "")} Estimate`}
              subheading="Tell us about your project. The estimate is free."
            />
          </FadeIn>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 md:py-32 px-6 lg:px-10" style={{ backgroundColor: "#2D3380" }}>
        <div className="max-w-[900px] mx-auto text-center">
          <LineReveal className="mb-6">
            <h2 className="font-heading text-4xl md:text-5xl font-bold text-white leading-[1.1]">Ready to Start Your {service.name.replace(/s$/, "")} Project?</h2>
          </LineReveal>
          <FadeIn delay={0.2}>
            <p className="font-body text-white/60 text-lg mb-10">Schedule your free consultation today.</p>
          </FadeIn>
          <FadeIn delay={0.4}>
            <Link href="/contact" className="inline-flex items-center gap-2 border-2 border-white text-white font-body font-semibold text-sm px-10 py-4 rounded-md hover:bg-white hover:text-primary transition-all duration-300">
              {company.ctaPrimary}
            </Link>
          </FadeIn>
        </div>
      </section>
    </main>
  );
}
