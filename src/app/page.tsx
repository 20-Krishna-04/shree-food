import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MOCK_CATEGORIES, MOCK_PRODUCTS } from "@/lib/mock-data";
import FoodCard from "@/components/customer/FoodCard";
import {
  ArrowRight,
  Flame,
  Phone,
  MessageCircle,
  ShieldCheck,
  Heart,
  Calendar,
  Home,
  Leaf,
  Clock,
  IndianRupee,
} from "lucide-react";

export default function HomePage() {
  const dishes = MOCK_PRODUCTS;

  return (
    <div className="space-y-16 sm:space-y-24 pb-20 overflow-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative bg-gradient-to-br from-cream-light via-cream to-cream-dark/50 pt-8 pb-12 sm:pt-12 sm:pb-16 overflow-hidden border-b border-orange-100/70">
        <div className="absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-orange-200/25 dark:bg-orange-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-0 w-[380px] h-[380px] rounded-full bg-amber-100/40 dark:bg-amber-500/5 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-100/90 dark:bg-orange-500/20 border border-orange-200 dark:border-orange-400/30 text-orange-900 dark:text-orange-200 text-xs sm:text-sm font-bold shadow-xs">
                <Flame className="w-4 h-4 text-primary animate-bounce" />
                <span>वाढदिवस व पार्टी ऑर्डर स्विकारली जाईल • संपर्क: 9284366544</span>
              </div>

              <div className="space-y-2">
                <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-navy tracking-tight leading-[1.12]">
                  Homemade Food <br />
                  <span className="inline-flex items-center gap-2 text-[#C81E1E] font-serif italic tracking-normal">
                    Made With Love
                    <Heart className="w-7 h-7 sm:w-9 sm:h-9 text-[#C81E1E] stroke-[2.2] shrink-0" />
                  </span>
                </h1>
                <p className="font-display font-bold text-lg sm:text-xl text-primary">
                  शुद्ध व स्वादिष्ट पदार्थ, थेट आपल्या दारी!
                </p>
              </div>

              <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto lg:mx-0 leading-relaxed">
                <strong className="text-navy font-bold">श्री फूड</strong> — Freshly prepared meals with hygienic ingredients and a touch of home. व्हेज बिर्याणी, पुलाव, गरमागरम पाव भाजी, गुलाब जाम, वडा पाव आणि साजूक तुपातील पुरण पोळी!
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  href="/menu"
                  id="hero-order-now-btn"
                  className="px-7 py-3.5 rounded-full bg-[#C81E1E] hover:bg-[#A61717] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-red-900/20 active:scale-95 transition-all flex items-center gap-2 group"
                >
                  <span>Order Now (ऑर्डर करा)</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <a
                  href="https://wa.me/919284366544?text=Hello%20Shree%20Food,%20I%20would%20like%20to%20order"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base shadow-md shadow-emerald-600/20 active:scale-95 transition-all flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp: 9284366544</span>
                </a>
              </div>
            </div>

            {/* Right Hero: Transparent Shri Food Emblem for Light & Dark Mode */}
            <div className="lg:col-span-6 relative">
              <Link href="/menu" className="block group mx-auto max-w-2xl">
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-8 rounded-full bg-amber-200/30 dark:bg-orange-500/15 blur-3xl -z-10" />
                  <Image
                    src="/images/shri-food-hero.png"
                    alt="Shri Food — Homemade Food, Freshly Prepared With Love"
                    width={600}
                    height={400}
                    priority
                    className="w-full h-auto object-contain drop-shadow-xl transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-extrabold text-primary uppercase tracking-wider">
            आपले पदार्थ
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-navy mt-1">
            Food Categories
          </h2>
          <p className="text-slate-600 text-sm mt-2">
            ताजे, चविष्ट आणि गरमागरम पदार्थ — बिर्याणी, पुलाव, स्नॅक्स आणि पारंपारिक मिठाई.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
          {MOCK_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/menu?category=${cat.id}`}
              className="group bg-white p-6 rounded-3xl border border-orange-100 hover:border-orange-300 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col items-center text-center"
            >
              <div className="relative w-28 h-28 rounded-2xl overflow-hidden mb-3 bg-slate-100 group-hover:scale-105 transition-transform shadow-xs">
                <Image
                  src={cat.image_url}
                  alt={cat.name}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </div>
              <h3 className="font-display font-bold text-base text-navy group-hover:text-primary transition-colors">
                {cat.name}
              </h3>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. ALL 6 FOOD DISHES (आपले पदार्थ) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-extrabold text-primary uppercase tracking-wider">
              श्री फूड आपले पदार्थ
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-navy mt-1">
              Our Complete Menu (सर्व पदार्थ)
            </h2>
          </div>
          <Link
            href="/menu"
            className="text-xs sm:text-sm font-bold text-primary hover:text-primary-hover flex items-center gap-1 group"
          >
            <span>Explore All 6 Dishes</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {dishes.map((dish) => (
            <FoodCard key={dish.id} product={dish} />
          ))}
        </div>
      </section>

      {/* 3.5. QUALITY HIGHLIGHTS STRIP */}
      <section className="bg-amber-100/70 border-y border-orange-200/60 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 grid grid-cols-3 gap-4 sm:gap-6 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/95 border border-orange-200/80 shadow-sm flex items-center justify-center text-navy">
                  <Home className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.75]" />
                </div>
                <span className="font-display font-bold text-xs sm:text-sm text-navy leading-snug">
                  Homemade <br /> Goodness
                </span>
              </div>

              <div className="flex flex-col items-center gap-2.5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/95 border border-orange-200/80 shadow-sm flex items-center justify-center text-navy">
                  <Leaf className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.75]" />
                </div>
                <span className="font-display font-bold text-xs sm:text-sm text-navy leading-snug">
                  Fresh <br /> Ingredients
                </span>
              </div>

              <div className="flex flex-col items-center gap-2.5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/95 border border-orange-200/80 shadow-sm flex items-center justify-center text-navy">
                  <ShieldCheck className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.75]" />
                </div>
                <span className="font-display font-bold text-xs sm:text-sm text-navy leading-snug">
                  Hygienic <br /> Preparation
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 text-center lg:text-left">
              <h3 className="font-serif italic font-bold text-2xl sm:text-3xl text-navy leading-snug flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span>
                  Because You Deserve <br className="hidden sm:block" /> The Best Homemade Food
                </span>
                <Heart className="w-6 h-6 text-[#C81E1E] stroke-[2.2]" />
              </h3>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE SHREE FOOD */}
      <section className="bg-white py-14 sm:py-16 border-y border-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-extrabold text-primary uppercase tracking-wider">
              The श्री फूड Advantage
            </span>
            <h2 className="font-serif italic font-bold text-3xl sm:text-4xl text-navy mt-1">
              Why Choose Shri Food?
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center mb-12 max-w-4xl mx-auto">
            <div className="flex flex-col items-center gap-2">
              <Heart className="w-8 h-8 text-[#C81E1E] stroke-[1.8]" />
              <span className="font-display font-bold text-sm text-navy">Made With Love</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <ShieldCheck className="w-8 h-8 text-navy stroke-[1.8]" />
              <span className="font-display font-bold text-sm text-navy">Hygienic &amp; Safe</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Clock className="w-8 h-8 text-navy stroke-[1.8]" />
              <span className="font-display font-bold text-sm text-navy">Fresh &amp; Daily</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <IndianRupee className="w-8 h-8 text-navy stroke-[1.8]" />
              <span className="font-display font-bold text-sm text-navy">Affordable Prices</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-cream/60 p-8 rounded-3xl border border-orange-100 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center mx-auto shadow-md">
                <Heart className="w-7 h-7" />
              </div>
              <h3 className="font-display font-bold text-lg text-navy">
                अस्सल घरगुती चव
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                कोणतेही प्रिझर्व्हेटिव्ह नाही! ताजे मसाले, साजूक तूप आणि अस्सल चव प्रत्येक पदार्थात.
              </p>
            </div>

            <div className="bg-cream/60 p-8 rounded-3xl border border-orange-100 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="font-display font-bold text-lg text-navy">
                १००% शुद्ध शाकाहारी व स्वच्छ
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                स्वच्छ व हायजेनिक स्वयंपाकघर. ऑर्डर मिळाल्यावरच गरमागरम तयार केले जाते.
              </p>
            </div>

            <div className="bg-cream/60 p-8 rounded-3xl border border-orange-100 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-navy text-white flex items-center justify-center mx-auto shadow-md">
                <Calendar className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display font-bold text-lg text-navy">
                पार्टी व वाढदिवस ऑर्डर्स
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                वाढदिवस, सण व पार्टीसाठी मोठ्या ऑर्डर्स वेळेवर तयार करून दिल्या जातात.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PARTY ORDERS & WHATSAPP BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-navy via-slate-900 to-navy rounded-3xl p-8 sm:p-12 text-white text-center relative overflow-hidden shadow-2xl border border-slate-800">
          <div className="relative z-10 max-w-2xl mx-auto space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/20 text-orange-400 text-xs font-bold uppercase tracking-wider">
              पार्टी व घरगुती कार्यक्रम
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight">
              वाढदिवस व पार्टी ऑर्डर स्विकारली जाईल!
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              कोणत्याही कौटुंबिक कार्यक्रमासाठी अथवा पार्टीसाठी अस्सल महाराष्ट्रीयन जेवणाची ऑर्डर देण्यासाठी त्वरित संपर्क साधा.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <a
                href="tel:9284366544"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-navy font-extrabold text-sm shadow-lg hover:bg-orange-50 transition-all active:scale-95"
              >
                <Phone className="w-4 h-4 text-primary" />
                <span>कॉल करा: 9284366544</span>
              </a>

              <a
                href="https://wa.me/919284366544?text=Hello%20Shree%20Food,%20I%20want%20to%20order%20for%20a%20party"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/30 transition-all active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp ग्रुप / ऑर्डर</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
