import React from "react";
import { Link } from "react-router-dom";
import { Car, Github, Twitter, Linkedin, Mail } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-white/5 bg-[#080c15]">
      <div className="container mx-auto px-4 py-12 md:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              to="/"
              className="flex items-center gap-2.5 mb-4 group"
            >
              <div className="w-8 h-8 bg-cyan-400 rounded-lg flex items-center justify-center">
                <Car className="h-4 w-4 text-slate-950" />
              </div>
              <span className="text-lg font-bold text-white">
                Ride<span className="text-cyan-400">Bridge</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500 mb-4 max-w-xs leading-relaxed">
              A community platform connecting commuters who travel the same routes. 
              Not a taxi service — a bridge between people.
            </p>
            <div className="flex gap-3">
              <a
                href="#"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:border-cyan-400/20 transition-all"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="#"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:border-cyan-400/20 transition-all"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="#"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:border-cyan-400/20 transition-all"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="mailto:support@ridebridge.com"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:border-cyan-400/20 transition-all"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <p className="font-semibold text-white text-sm mb-4 uppercase tracking-wider">
              Platform
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  to="/search"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Find a Ride
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Offer a Ride
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <p className="font-semibold text-white text-sm mb-4 uppercase tracking-wider">
              Legal
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  to="#"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  to="#"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="#"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Community Guidelines
                </Link>
              </li>
              <li>
                <Link
                  to="#"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Safety
                </Link>
              </li>
            </ul>
          </div>

          {/* Community */}
          <div>
            <p className="font-semibold text-white text-sm mb-4 uppercase tracking-wider">
              Community
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link
                  to="/about"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Our Mission
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Help & Support
                </Link>
              </li>
              <li>
                <Link
                  to="#"
                  className="text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  Blog
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} RideBridge. Community-driven ride sharing.
          </p>
          <p className="text-xs text-slate-600">
            Made with ♥ for commuters everywhere
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;