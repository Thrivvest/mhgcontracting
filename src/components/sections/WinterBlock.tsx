import Link from "next/link";

/**
 * Seasonal block (ClickUp 1k61qur9zfx). Comes down 2027-03-01: delete this file
 * and its use in src/app/page.tsx.
 */
export default function WinterBlock() {
  return (
    <section className="py-10 md:py-12 px-6 lg:px-10 bg-white">
      <div className="max-w-[900px] mx-auto text-center">
        <h2 className="font-heading text-2xl md:text-3xl font-bold text-[#1A1A2E] mb-3">
          Winter is indoor project season
        </h2>
        <p className="font-body text-[#1A1A2E]/70 text-base md:text-lg leading-relaxed mb-6">
          Kitchens, bathrooms and basements are indoor work, so they do not wait on the weather. Winter is a good time to plan one and get an estimate.
        </p>
        <Link
          href="/services"
          className="inline-flex items-center gap-2 border-2 border-[#2D3380] text-[#2D3380] font-body font-semibold text-base px-8 py-3 rounded-lg hover:bg-[#2D3380] hover:text-white transition-colors duration-300"
        >
          See our services
        </Link>
      </div>
    </section>
  );
}
