import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageCircle,
  ChevronDown,
  Loader2,
  CheckCircle2,
  Siren,
} from "lucide-react";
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
    icon: Mail,
    title: "Email",
    value: "support@ridebridge.com",
    href: "mailto:support@ridebridge.com",
    description: "We reply within 24 hours",
  },
  {
    icon: Phone,
    title: "Phone",
    value: "+91 97256 04997",
    href: "tel:+919725604997",
    description: "Available 24/7",
  },
  { icon: MapPin, title: "Location", value: "Mumbai, Maharashtra", description: "India" },
];

const faqs = [
  {
    question: "How do I book a ride?",
    answer:
      "Search your route, open a ride that suits you and tap “Request seat”. The driver gets a notification and confirms or declines. Once confirmed, a private chat opens so you can agree on the pickup point.",
  },
  {
    question: "Is RideBridge safe?",
    answer:
      "Aadhaar and driving licence numbers are validated before a profile is marked verified, drivers approve every rider, and riders rate drivers after each trip. If anything feels wrong, use the emergency line below.",
  },
  {
    question: "How do payments work?",
    answer:
      "RideBridge doesn't take a cut or handle money. The price shown is the cost per seat set by the driver; settle it directly with them, ideally before you set off.",
  },
  {
    question: "Can I cancel a booking?",
    answer:
      "Yes. Open Dashboard → My rides or Bookings and cancel there. Please cancel early so someone else can take the seat.",
  },
  {
    question: "How do I become a driver?",
    answer:
      "Sign up as a driver with your vehicle and licence details. You can post your first ride straight from the dashboard.",
  },
  {
    question: "What if I have issues during a ride?",
    answer:
      "For anything urgent call the emergency line. For everything else, send us a message with the subject “Safety Concern” and we'll follow up.",
  },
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
        <title>Contact Us - RideBridge</title>
        <meta name="description" content="Get in touch with RideBridge support. Find answers to common questions." />
      </Helmet>

      <div className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
          <p className="eyebrow mb-3">Help &amp; support</p>
          <h1 className="mb-3 text-4xl font-bold text-white md:text-5xl">
            How can we <span className="text-cyan-400">help?</span>
          </h1>
          <p className="mx-auto max-w-xl text-slate-300">
            Questions about a booking, your account or safety — we're here for you.
          </p>
        </motion.div>

        <div className="mb-16 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Contact form */}
          <motion.form
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onSubmit={handleSubmit}
            noValidate
            className="glass-card p-5 sm:p-6"
          >
            <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-white">
              <MessageCircle className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Send us a message
            </h2>

            <div className="space-y-4">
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
                    placeholder="Your name"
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
                      {opt}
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

              <Button type="submit" variant="brand" disabled={isLoading} className="h-12 w-full text-base">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                {isLoading ? "Sending…" : "Send message"}
              </Button>

              {sent && (
                <p className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200" role="status">
                  <CheckCircle2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  Thanks — your message is with our team. We usually reply within 24 hours.
                </p>
              )}
            </div>
          </motion.form>

          {/* Contact details + emergency */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            <div className="glass-card p-5 sm:p-6">
              <h2 className="mb-5 text-lg font-semibold text-white">Reach us directly</h2>
              <ul className="space-y-5">
                {contactInfo.map((info) => (
                  <li key={info.title} className="flex items-start gap-4">
                    <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                      <info.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-medium text-white">{info.title}</h3>
                      {info.href ? (
                        <a href={info.href} className="text-sm text-cyan-300 hover:text-cyan-200">
                          {info.value}
                        </a>
                      ) : (
                        <p className="text-sm text-cyan-300">{info.value}</p>
                      )}
                      <p className="text-xs text-slate-400">{info.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div id="emergency" className="scroll-mt-24 rounded-2xl border border-red-400/30 bg-red-500/10 p-5 sm:p-6">
              <h2 className="mb-1.5 flex items-center gap-2 text-lg font-semibold text-white">
                <Siren className="h-5 w-5 text-red-300" aria-hidden="true" />
                Emergency during a ride?
              </h2>
              <p className="mb-4 text-sm leading-relaxed text-red-100/90">
                If you are in immediate danger call 112 first. Our safety line is open around the clock.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild className="h-11 flex-1 border-0 bg-red-500 font-semibold text-white hover:bg-red-600">
                  <a href="tel:112">
                    <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
                    Call 112
                  </a>
                </Button>
                <Button asChild variant="quiet" className="h-11 flex-1">
                  <a href="tel:+919725604997">RideBridge safety line</a>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* FAQ */}
        <motion.section
          id="faq"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-3xl scroll-mt-24"
        >
          <h2 className="mb-8 text-center text-2xl font-bold text-white md:text-3xl">
            Frequently asked <span className="text-cyan-400">questions</span>
          </h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details key={faq.question} className="glass-card group px-5 py-1 open:border-cyan-400/25">
                <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-medium text-white [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <ChevronDown
                    className="h-5 w-5 flex-shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-slate-300">{faq.answer}</p>
              </details>
            ))}
          </div>
        </motion.section>
      </div>
    </>
  );
};

export default ContactPage;
