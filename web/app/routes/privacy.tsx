import { Container } from "@/components/landing/container";
import { Link } from "react-router";

export function meta() {
  return [
    { title: "Privacy Policy | Domain Monster " },
    { name: "description", content: "Domain Monster privacy policy — how we collect, use, and protect your data." },
  ];
}

export default function Privacy() {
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
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: February 2025</p>

          <div className="mt-12 space-y-10 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-12 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:first:mt-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
            <section>
              <h2>1. Introduction</h2>
              <p>
                Domain Monster (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website, services, and AI-powered website operator (collectively, the &quot;Service&quot;). By using the Service, you agree to the practices described in this policy.
              </p>
            </section>

            <section>
              <h2>2. Information We Collect</h2>
              <p>We may collect information that you provide directly to us, including:</p>
              <ul>
                <li><strong>Account information:</strong> name, email address, and password when you register or join our alpha program.</li>
                <li><strong>Project and usage data:</strong> website ideas, descriptions, and preferences you submit to generate or customize websites.</li>
                <li><strong>Communications:</strong> messages you send to us (e.g., support requests or feedback).</li>
                <li><strong>Technical data:</strong> IP address, browser type, device information, and usage patterns when you access the Service.</li>
              </ul>
            </section>

            <section>
              <h2>3. How We Use Your Information</h2>
              <p>We use the information we collect to:</p>
              <ul>
                <li>Provide, maintain, and improve the Service.</li>
                <li>Process your requests and generate website code and content based on your inputs.</li>
                <li>Send you updates, invites, and support-related communications.</li>
                <li>Analyze usage to improve our product and user experience.</li>
                <li>Comply with legal obligations and protect our rights.</li>
              </ul>
            </section>

            <section>
              <h2>4. Data Sharing and Disclosure</h2>
              <p>
                We do not sell your personal information. We may share your information only in the following circumstances: with service providers who assist our operations (under strict confidentiality), when required by law or to protect our rights, or in connection with a merger or sale of assets (with notice where required).
              </p>
            </section>

            <section>
              <h2>5. Data Retention and Security</h2>
              <p>
                We retain your information for as long as your account is active or as needed to provide the Service and fulfill the purposes described in this policy. We implement appropriate technical and organizational measures to protect your data against unauthorized access, alteration, or destruction.
              </p>
            </section>

            <section>
              <h2>6. Your Rights</h2>
              <p>
                Depending on your location, you may have the right to access, correct, delete, or port your personal data, or to object to or restrict certain processing. To exercise these rights, contact us at <a href="mailto:hello@domain.any.monster" className="text-primary hover:underline">hello@domain.any.monster</a>.
              </p>
            </section>

            <section>
              <h2>7. Cookies and Similar Technologies</h2>
              <p>
                We may use cookies and similar technologies to operate the Service, remember your preferences, and analyze traffic. You can control cookie settings through your browser.
              </p>
            </section>

            <section>
              <h2>8. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of material changes by posting the updated policy on this page and updating the &quot;Last updated&quot; date. Your continued use of the Service after changes constitutes acceptance of the revised policy.
              </p>
            </section>

            <section>
              <h2>9. Contact Us</h2>
              <p>
                For questions about this Privacy Policy or our data practices, contact us at <a href="mailto:hello@domain.any.monster" className="text-primary hover:underline">hello@domain.any.monster</a>.
              </p>
            </section>
          </div>
        </Container>
      </main>
    </div>
  );
}
