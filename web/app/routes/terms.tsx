import { Container } from "@/components/landing/container";
import { Link } from "react-router";

export function meta() {
  return [
    { title: "Terms of Service | Domain Monster " },
    { name: "description", content: "Domain Monster terms of service — rules and conditions for using our website operator." },
  ];
}

export default function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <Container className="max-w-[720px] flex h-16 items-center justify-between px-4 md:px-8">
          <Link to="/" className="text-sm font-medium hover:text-primary transition-colors">
            ← Back to Domain Monster 
          </Link>
        </Container>
      </header>

      <main>
        <Container className="max-w-[720px] pt-28 pb-24 px-4 md:px-8">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Terms of Service</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: February 2025</p>

          <div className="mt-12 space-y-10 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-12 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:first:mt-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
            <section>
              <h2>1. Acceptance of Terms</h2>
              <p>
                By accessing or using Domain Monster (&quot;Service&quot;), you agree to be bound by these Terms of Service (&quot;Terms&quot;). If you do not agree, do not use the Service. We may update these Terms from time to time; continued use after changes constitutes acceptance.
              </p>
            </section>

            <section>
              <h2>2. Description of Service</h2>
              <p>
                Domain Monster provides an AI-powered platform that helps you design, analyze, and generate website concepts and code. The Service may include market insights, UX recommendations, domain guidance, and code generation. We reserve the right to modify, suspend, or discontinue any part of the Service with or without notice.
              </p>
            </section>

            <section>
              <h2>3. Eligibility and Account</h2>
              <p>
                You must be at least 18 years old (or the age of majority in your jurisdiction) to use the Service. You are responsible for maintaining the confidentiality of your account credentials and for all activity under your account. You must provide accurate and complete information when signing up or joining programs such as our alpha.
              </p>
            </section>

            <section>
              <h2>4. Acceptable Use</h2>
              <p>You agree not to:</p>
              <ul>
                <li>Use the Service for any illegal purpose or in violation of any applicable laws.</li>
                <li>Infringe on the intellectual property or other rights of Domain Monster or third parties.</li>
                <li>Attempt to gain unauthorized access to our systems, other accounts, or any data not intended for you.</li>
                <li>Transmit malware, spam, or any content that is harmful, abusive, or offensive.</li>
                <li>Resell, sublicense, or commercially exploit the Service in a manner not permitted by us.</li>
                <li>Use automated means (e.g., scraping, bots) to access the Service without our prior consent.</li>
              </ul>
              <p>We may suspend or terminate your access if we believe you have violated these Terms.</p>
            </section>

            <section>
              <h2>5. Intellectual Property and Your Content</h2>
              <p>
                Domain Monster and its licensors own all rights in the Service, including design, code, and branding. You retain ownership of content you submit (e.g., website ideas, descriptions). By submitting content, you grant us a non-exclusive, worldwide, royalty-free license to use, process, and display that content as needed to provide and improve the Service. Generated code and outputs may be subject to separate license terms we provide with the output.
              </p>
            </section>

            <section>
              <h2>6. Disclaimers</h2>
              <p>
                THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. WE DO NOT GUARANTEE THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR THAT GENERATED CODE OR RECOMMENDATIONS ARE SUITABLE FOR YOUR PARTICULAR USE. YOU USE THE SERVICE AT YOUR OWN RISK.
              </p>
            </section>

            <section>
              <h2>7. Limitation of Liability</h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, Domain Monster AND ITS AFFILIATES, OFFICERS, AND EMPLOYEES SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, DATA, OR GOODWILL, ARISING FROM YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT YOU PAID US IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM, OR ONE HUNDRED US DOLLARS ($100), WHICHEVER IS GREATER.
              </p>
            </section>

            <section>
              <h2>8. Indemnification</h2>
              <p>
                You agree to indemnify and hold harmless Domain Monster and its affiliates from any claims, damages, or expenses (including reasonable attorneys&apos; fees) arising from your use of the Service, your content, or your violation of these Terms or any law.
              </p>
            </section>

            <section>
              <h2>9. Governing Law and Disputes</h2>
              <p>
                These Terms are governed by the laws of the United States and the State of Delaware, without regard to conflict of law principles. Any dispute shall be resolved in the courts located in Delaware, and you consent to personal jurisdiction there.
              </p>
            </section>

            <section>
              <h2>10. General</h2>
              <p>
                If any provision of these Terms is held invalid, the remaining provisions remain in effect. Our failure to enforce any right does not waive that right. These Terms constitute the entire agreement between you and Domain Monster regarding the Service.
              </p>
            </section>

            <section>
              <h2>11. Contact</h2>
              <p>
                For questions about these Terms, contact us at <a href="mailto:hello@domain.any.monster" className="text-primary hover:underline">hello@domain.any.monster</a>.
              </p>
            </section>
          </div>
        </Container>
      </main>
    </div>
  );
}
