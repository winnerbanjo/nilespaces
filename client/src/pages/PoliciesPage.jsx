import React from 'react';

export default function PoliciesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="px-3 py-1 bg-cream-200 text-ink-700 rounded-full text-xs font-bold uppercase tracking-wider">
          Legal & Governance
        </span>
        <h1 className="text-3xl font-extrabold text-ink">
          Service Terms & Policies
        </h1>
        <p className="text-xs text-ink-500">
          Nile Africa Technologies Ltd · Operating Nile Space
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#FFEED9] shadow-sm space-y-8 text-xs sm:text-sm text-ink-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">1. Domain Registration & NiRA Accordance</h2>
          <p>
            All .ng, .com.ng, and associated Nigerian domain registrations are executed under the accredited policies of the Nigeria Internet Registration Association (NiRA) and ICANN. Domains are registered strictly in the registrant details provided by the customer at checkout.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">2. Honest Naira Pricing & Renewals</h2>
          <p>
            Nile Space commits to flat, honest pricing displayed in Nigerian Naira (NGN). We publish both the first-year registration cost and the annual renewal cost before purchase. No introductory discounts with unexpected renewal spikes.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">3. Refund Policy (Including the Vela Scenario)</h2>
          <p>
            In any scenario where payment is received by Nile Space but upstream registration or fulfilment fails (such as registry lock, quarantine, or registry race conditions), a 100% automated refund is queued immediately back to the original Paystack payment method. Nile Space does not substitute replacement domains without the customer's explicit selection.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">4. Hosting & Email Availability SLA</h2>
          <p>
            Basic Web Hosting and Business Email services are hosted on resilient cloud infrastructure with daily remote backups. Service management is governed from your Nile Space account with direct access to cPanel and Webmail.
          </p>
        </section>
      </div>
    </div>
  );
}
