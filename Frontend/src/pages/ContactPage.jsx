import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageCircle,
  HelpCircle,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

// EXTERNAL: Firebase Realtime Database is used to store contact form submissions.
// The import below requires firebase.js to be properly configured.
// If RTDB is not set up, the form submission will fail gracefully with a toast.
import { rtdb } from "@/firebase";
import { ref, push, serverTimestamp } from "firebase/database";

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const subjectOptions = [
    "Booking Issue",
    "Account Help",
    "Safety Concern",
    "Feature Request",
    "General Inquiry",
  ];

  const handleSubmit = async () => {
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const messagesRef = ref(rtdb, "contact_messages");
      await push(messagesRef, {
        ...formData,
        submittedAt: serverTimestamp(),
      });
      toast({ title: "Message Sent!", description: "We'll get back to you soon." });
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      console.error("Error submitting contact form:", error);
      toast({
        title: "Submission Failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const contactInfo = [
    { icon: Mail, title: "Email", value: "support@ridebridge.com", description: "Response within 24 hours" },
    { icon: Phone, title: "Phone", value: "+91 97256 04997", description: "24/7 support" },
    { icon: MapPin, title: "Location", value: "Mumbai, Maharashtra", description: "In-person support" },
  ];

  const faqs = [
    { question: "How do I book a ride?", answer: "Search for rides, filter by your preferences, and click 'Connect' to chat with the driver." },
    { question: "Is RideBridge safe?", answer: "Yes! We verify user profiles with Aadhar and mobile. Drivers provide license details, and we have a rating system." },
    { question: "How do payments work?", answer: "Payments are directly between riders and drivers. Discuss payment methods before the trip." },
    { question: "Can I cancel a booking?", answer: "Yes, cancel through your dashboard. Cancel early to give others a chance to book." },
    { question: "How do I become a driver?", answer: "Sign up as a driver with your vehicle details and license. Start posting rides immediately." },
    { question: "What if I have issues during a ride?", answer: "Contact our support team immediately. We're available 24/7 to help." },
  ];

  return (
    <>
      <Helmet>
        <title>Contact Us - RideBridge</title>
        <meta name="description" content="Get in touch with RideBridge support. Find answers to common questions." />
      </Helmet>

      <div className="container mx-auto px-4 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-3">
            Get in <span className="text-cyan-400">Touch</span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto">
            Have questions or need help? We're here for you.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-cyan-400" />
                Send a Message
              </h2>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5 font-medium">Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Your name"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5 font-medium">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="you@email.com"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5 font-medium">Subject</label>
                  <select
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    className="input-field"
                  >
                    <option value="">Select a subject</option>
                    {subjectOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5 font-medium">Message</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="How can we help?"
                    rows={5}
                    className="input-field resize-none"
                  />
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-11"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isLoading ? "Sending..." : "Send Message"}
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold text-white mb-5">Contact Information</h2>
              <div className="space-y-5">
                {contactInfo.map((info, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-cyan-400/10 border border-cyan-400/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <info.icon className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-medium text-sm">{info.title}</h3>
                      <p className="text-cyan-400 text-sm">{info.value}</p>
                      <p className="text-xs text-slate-500">{info.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick FAQ */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-400" />
                Quick FAQ
              </h2>
              <div className="space-y-3">
                {faqs.slice(0, 3).map((faq, i) => (
                  <div key={i} className="border-b border-white/5 pb-3 last:border-0">
                    <h3 className="text-white text-sm font-medium mb-1">{faq.question}</h3>
                    <p className="text-xs text-slate-400">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full FAQ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-2xl font-bold text-white mb-8 text-center">
            Frequently Asked <span className="text-cyan-400">Questions</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                viewport={{ once: true }}
                className="glass-card p-5"
              >
                <h3 className="text-sm text-white font-medium mb-2">
                  <span className="text-cyan-400 mr-1.5">Q.</span>
                  {faq.question}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <span className="text-amber-400 mr-1.5">A.</span>
                  {faq.answer}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Emergency */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16"
        >
          <div className="glass-card p-8 text-center border-red-500/20">
            <h2 className="text-xl font-semibold text-white mb-2">Emergency Support</h2>
            <p className="text-sm text-slate-400 mb-4">Experiencing an emergency during a ride?</p>
            <Button asChild className="bg-red-500 hover:bg-red-600 text-white border-0 font-semibold">
              <a href="tel:+919725604997">
                <Phone className="w-4 h-4 mr-2" />
                Emergency Call
              </a>
            </Button>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default ContactPage;