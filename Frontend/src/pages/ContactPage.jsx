import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { Loader2, Phone, Siren } from "lucide-react";
import Faq from "@/components/Faq";
import { faqs } from "@/lib/faqs";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

// EXTERNAL: Firebase Realtime Database is used to store contact form submissions.
// The import below requires firebase.js to be properly configured.
// If RTDB is not set up, the form submission will fail gracefully with a toast.
import { rtdb } from "@/firebase";
import { ref, push, serverTimestamp } from "firebase/database";

const subjectOptions = [
  "Booking Issue",
  "Account Help",
  "Safety Concern",
  "Feature Request",
  "General Inquiry",
];

const contactInfo = [
  {
    title: "Email",
    value: "support@ridebridge.com",
    href: "mailto:support@ridebridge.com",
    description: "We reply within 24 hours",
  },
  {
    title: "Phone",
    value: "+91 97256 04997",
    href: "tel:+919725604997",
    description: "Available 24/7",
  },
  { title: "Location", value: "Mumbai, Maharashtra", description: "India" },
];

const ContactPage = () => {
  const [formData, setFormData] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setSent(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!formData.name.trim()) next.name = "Please tell us your name.";
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) next.email = "Enter a valid email so we can reply.";
    if (!formData.subject) next.subject = "Pick the topic that fits best.";
    if (formData.message.trim().length < 10) next.message = "Add a little more detail (at least 10 characters).";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setIsLoading(true);
    try {
      const messagesRef = ref(rtdb, "contact_messages");
      await push(messagesRef, {
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject,
        message: formData.message.trim(),
        submittedAt: serverTimestamp(),
      });
      setSent(true);
      toast({ title: "Message sent", description: "We'll get back to you soon." });
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      console.error("Error submitting contact form:", error);
      toast({
        title: "Message not sent",
        description: "Something went wrong. Please try again or email us directly.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fieldProps = (name) => ({
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
  });

  const fieldError = (name) =>
    errors[name] ? (
      <p id={`contact-${name}-error`} className="field-error" role="alert">
        {errors[name]}
      </p>
    ) : null;

  return (
    <>
      <Helmet>
        <title>Help - RideBridge</title>
        <meta name="description" content="Get in touch with RideBridge support. Find answers to common questions." />
      </Helmet>

      <div className="container mx-auto py-8 md:py-12">
        <h1 className="page-title">Help</h1>
        <p className="mt-2 max-w-xl text-soft">
          Questions about a booking, your account or safety. Check the answers below or send us a
          message.
        </p>

        <div
          id="emergency"
          className="mt-6 flex scroll-mt-24 flex-col gap-4 rounded-lg border border-danger/40 bg-danger-tint p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <Siren className="h-[18px] w-[18px] text-danger" aria-hidden="true" />
              Emergency during a ride?
            </h2>
            <p className="mt-1 text-[15px] leading-relaxed text-ink">
              If you are in immediate danger call 112 first. Our safety line is open around the clock.
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-col gap-2 sm:flex-row">
            <Button asChild variant="destructive">
              <a href="tel:112">
                <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
                Call 112
              </a>
            </Button>
            <Button asChild variant="quiet">
              <a href="tel:+919725604997">RideBridge safety line</a>
            </Button>
          </div>
        </div>

        <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
          {/* Contact form */}
          <form onSubmit={handleSubmit} noValidate>
            <h2 className="section-title border-b border-ink pb-2">Send us a message</h2>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="field-label">Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="input-field"
                    {...fieldProps("name")}
                  />
                  {fieldError("name")}
                </div>
                <div>
                  <label htmlFor="contact-email" className="field-label">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="you@example.com"
                    className="input-field"
                    {...fieldProps("email")}
                  />
                  {fieldError("email")}
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="field-label">Topic</label>
                <select
                  id="contact-subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  className="input-field"
                  {...fieldProps("subject")}
                >
                  <option value="">Select a topic</option>
                  {subjectOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt.charAt(0) + opt.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
                {fieldError("subject")}
              </div>

              <div>
                <label htmlFor="contact-message" className="field-label">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder="Tell us what happened and how we can help"
                  rows={5}
                  maxLength={2000}
                  className="input-field resize-none"
                  {...fieldProps("message")}
                />
                {fieldError("message")}
              </div>

              <Button type="submit" variant="brand" disabled={isLoading} className="px-6">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {isLoading ? "Sending…" : "Send message"}
              </Button>

              {sent && (
                <p className="rounded-md bg-brand-tint px-3 py-2 text-[15px] font-medium text-brand-hover" role="status">
                  Thanks, your message is with our team. We usually reply within 24 hours.
                </p>
              )}
            </div>
          </form>

          {/* Contact details */}
          <div>
            <h2 className="section-title border-b border-ink pb-2">Reach us directly</h2>
            <dl className="rows">
              {contactInfo.map((info) => (
                <div key={info.title} className="py-3.5">
                  <dt className="text-sm text-soft">{info.title}</dt>
                  <dd className="mt-0.5 text-base font-semibold text-ink">
                    {info.href ? (
                      <a href={info.href} className="text-link">
                        {info.value}
                      </a>
                    ) : (
                      info.value
                    )}
                  </dd>
                  <dd className="text-sm text-soft">{info.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* FAQ */}
        <section id="faq" className="mt-14 scroll-mt-24">
          <h2 className="mb-4 text-xl font-bold text-ink">Frequently asked questions</h2>
          <div className="max-w-3xl">
            <Faq items={faqs} />
          </div>
        </section>
      </div>
    </>
  );
};

export default ContactPage;
