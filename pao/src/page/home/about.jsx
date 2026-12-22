
import React, { useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Truck,
  ShieldCheck,
  Heart,

  PackageCheck,
  MapPin,
  Sparkles,
  Leaf,
 
  ChefHat,
  CheckCircle2,
  Utensils,
  
} from "lucide-react";

import Footer from "../../layout/Footer.jsx";
import Navbar from "../../layout/Navbar.jsx";

const features = [
  {
    icon: <Leaf size={25} />,
    title: "วัตถุดิบคุณภาพ",
    description:
      "ใส่ใจในการคัดสรรวัตถุดิบที่มีคุณภาพ เพื่อให้ทุกคำเต็มไปด้วยความอร่อย",
  },
  {
    icon: <ChefHat size={25} />,
    title: "พิถีพิถันทุกขั้นตอน",
    description:
      "ใส่ใจตั้งแต่การเตรียมวัตถุดิบ การปรุง ไปจนถึงการบรรจุสินค้า",
  },
  {
    icon: <ShieldCheck size={25} />,
    title: "สะอาดและปลอดภัย",
    description:
      "ให้ความสำคัญกับมาตรฐานความสะอาดและการดูแลคุณภาพอาหาร",
  },
  {
    icon: <Truck size={25} />,
    title: "จัดส่งทั่วประเทศ",
    description:
      "พร้อมส่งมอบความอร่อยถึงลูกค้าทุกพื้นที่ ด้วยบริการจัดส่งที่ใส่ใจ",
  },
];

const values = [
  {
    number: "01",
    title: "คุณภาพที่ใส่ใจ",
    description: "เลือกสิ่งที่ดีที่สุดเพื่อส่งมอบอาหารที่มีคุณภาพให้ลูกค้า",
  },
  {
    number: "02",
    title: "ความสดใหม่",
    description: "ดูแลทุกขั้นตอนเพื่อรักษาความสดใหม่และรสชาติของอาหาร",
  },
  {
    number: "03",
    title: "บริการด้วยใจ",
    description: "ให้ความสำคัญกับลูกค้าทุกคนและทุกคำสั่งซื้อ",
  },
];

const About = () => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("about-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll(".about-reveal").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <main className="overflow-hidden bg-[#fffdf8] text-[#33251c]">

      <style>{`
        @keyframes about-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }

        @keyframes about-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        .about-float {
          animation: about-float 5s ease-in-out infinite;
        }

        .about-reveal {
          opacity: 0;
          transform: translateY(35px);
          transition: opacity .8s ease, transform .8s ease;
        }

        .about-reveal.about-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .about-delay-1 { transition-delay: .12s; }
        .about-delay-2 { transition-delay: .24s; }
        .about-delay-3 { transition-delay: .36s; }

        .about-marquee {
          animation: about-marquee 28s linear infinite;
        }

        .about-marquee:hover {
          animation-play-state: paused;
        }

        @media (prefers-reduced-motion: reduce) {
          .about-float, .about-marquee {
            animation: none;
          }
          .about-reveal {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>

      <Navbar />

      {/* ================= HERO ================= */}

      <section className="relative bg-[#fff0d9]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16 lg:py-28">

          <div className="about-reveal relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#f2c99d] bg-white/70 px-4 py-2 text-sm font-semibold text-[#df711c]">
              <Sparkles size={16} />
              ABOUT OUR BRAND
            </div>

            <h1 className="text-4xl font-black leading-[1.25] tracking-tight sm:text-5xl lg:text-[62px]">
              ส่งต่อความอร่อย
              <br />
              <span className="text-[#ef8127]">ด้วยความใส่ใจ</span>
              <br />
              ในทุกคำ
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-[#806b5b] sm:text-lg">
              เพราะเราเชื่อว่าอาหารที่ดีไม่ได้มีเพียงรสชาติ
              แต่ยังเต็มไปด้วยความตั้งใจและความใส่ใจในทุกขั้นตอน
              พร้อมส่งมอบความอร่อยจากเราไปถึงคุณ
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#our-story"
                className="group inline-flex items-center gap-3 rounded-full bg-[#f47b20] px-7 py-4 font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-1 hover:bg-[#df6813]"
              >
                รู้จักเราเพิ่มเติม
                <ArrowRight
                  size={19}
                  className="transition group-hover:translate-x-1"
                />
              </a>

              <div className="flex items-center gap-2 text-sm font-semibold text-[#846d5b]">
                <Heart size={18} className="fill-[#ef8127] text-[#ef8127]" />
                Made with Care
              </div>
            </div>

            <div className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-[#e9cfb0] pt-7">
              <div>
                <p className="text-2xl font-black text-[#e97920]">Fresh</p>
                <p className="mt-1 text-xs text-[#927c69]">สดใหม่</p>
              </div>
              <div>
                <p className="text-2xl font-black text-[#e97920]">Quality</p>
                <p className="mt-1 text-xs text-[#927c69]">คุณภาพ</p>
              </div>
              <div>
                <p className="text-2xl font-black text-[#e97920]">Care</p>
                <p className="mt-1 text-xs text-[#927c69]">ใส่ใจ</p>
              </div>
            </div>
          </div>

          <div className="about-reveal about-delay-2 relative">
            <div className="absolute -right-5 -top-8 h-40 w-40 rounded-full bg-[#f9c47c]/50 blur-3xl" />

            <div className="relative overflow-hidden rounded-[35px] shadow-2xl shadow-orange-900/10">
              <img
                src="https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1200&q=85"
                alt="อาหารนึ่งและติ่มซำ"
                className="h-[390px] w-full object-cover sm:h-[530px]"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#28180e]/60 via-transparent to-transparent" />

              <div className="absolute bottom-0 left-0 p-7 text-white sm:p-9">
                <p className="text-sm font-semibold tracking-[3px] text-orange-200">
                  MADE WITH LOVE
                </p>
                <h2 className="mt-2 text-3xl font-black sm:text-4xl">
                  ความอร่อยที่คุณสัมผัสได้
                </h2>
                <p className="mt-3 text-sm text-white/80">
                  ทุกความใส่ใจ คือความอร่อยที่เราตั้งใจส่งมอบ
                </p>
              </div>
            </div>

            <div className="about-float absolute -bottom-7 -left-5 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-xl sm:-left-10 sm:p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fff0dc] text-[#ed7a22]">
                <PackageCheck size={27} />
              </div>
              <div>
                <p className="font-black text-[#382719]">
                  Quality First
                </p>
                <p className="text-xs text-[#9a8877]">
                  ใส่ใจในทุกการจัดส่ง
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[#ffce91]/20 blur-3xl" />
      </section>

      {/* ================= BRAND MARQUEE ================= */}

      <section className="overflow-hidden bg-[#f47b20] py-5 text-white">
        <div className="about-marquee flex w-max items-center gap-12 whitespace-nowrap text-sm font-black tracking-[3px]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-12">
              <span>FRESH FOOD</span>
              <Sparkles size={18} />
              <span>QUALITY DELIVERY</span>
              <Heart size={18} />
              <span>MADE WITH CARE</span>
              <Utensils size={18} />
            </div>
          ))}
        </div>
      </section>

      {/* ================= OUR STORY ================= */}

      <section
        id="our-story"
        className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32"
      >
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">

          <div className="about-reveal relative">
            <div className="grid grid-cols-2 gap-4">
              <img
                src="https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=700&q=85"
                alt="ซาลาเปานึ่ง"
                className="mt-12 h-64 w-full rounded-[25px] object-cover shadow-lg sm:h-80"
              />
              <img
                src="https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=700&q=85"
                alt="อาหารติ่มซำ"
                className="h-64 w-full rounded-[25px] object-cover shadow-lg sm:h-80"
              />
            </div>

            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 rounded-2xl bg-[#fff0d9] px-7 py-4 text-center shadow-lg">
              <p className="text-sm font-black text-[#e77a20]">
                OUR STORY
              </p>
              <p className="mt-1 text-xs text-[#927b65]">
                เรื่องราวของความอร่อย
              </p>
            </div>
          </div>

          <div className="about-reveal about-delay-1">
            <p className="mb-4 text-sm font-black tracking-[3px] text-[#ed7b22]">
              WHO WE ARE
            </p>

            <h2 className="text-3xl font-black leading-tight sm:text-5xl">
              มากกว่าอาหาร
              <br />
              คือความตั้งใจ
              <span className="text-[#ed7b22]"> ที่ส่งถึงคุณ</span>
            </h2>

            <p className="mt-7 leading-8 text-[#857466]">
              เรามุ่งมั่นในการส่งมอบซาลาเปาและขนมจีบที่มีคุณภาพ
              โดยให้ความสำคัญกับทุกขั้นตอน ตั้งแต่การคัดสรรวัตถุดิบ
              การเตรียมอาหาร ไปจนถึงการบรรจุและจัดส่ง
            </p>

            <p className="mt-4 leading-8 text-[#857466]">
              เราอยากให้ทุกคำสั่งซื้อเป็นประสบการณ์ที่ดี
              และให้ลูกค้าสามารถเพลิดเพลินกับอาหารที่อร่อย
              พร้อมความสะดวกสบายในการสั่งซื้อจากทุกพื้นที่
            </p>

            <div className="mt-8 flex items-center gap-4 border-t border-[#f0e2d3] pt-7">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0d9] text-[#e77a20]">
                <Heart size={27} />
              </div>
              <div>
                <p className="font-black">ใส่ใจในทุกรายละเอียด</p>
                <p className="mt-1 text-sm text-[#9a8878]">
                  เพราะทุกความอร่อยเริ่มต้นจากความตั้งใจ
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ================= QUALITY ================= */}

      <section className="bg-[#fff1df] px-5 py-24 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-7xl">

          <div className="about-reveal mx-auto max-w-2xl text-center">
            <p className="text-sm font-black tracking-[3px] text-[#e97b22]">
              OUR QUALITY
            </p>
            <h2 className="mt-4 text-3xl font-black sm:text-5xl">
              คุณภาพที่เรา
              <span className="text-[#ed7b22]"> ใส่ใจ</span>
            </h2>
            <p className="mt-5 leading-8 text-[#927b68]">
              เราเชื่อว่าอาหารที่ดีเริ่มต้นจากความใส่ใจ
              และความพิถีพิถันในทุกกระบวนการ
            </p>
          </div>

          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item, index) => (
              <div
                key={item.title}
                className={`about-reveal about-delay-${index % 4} group rounded-[25px] border border-[#f1dfc9] bg-white p-7 transition duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-orange-900/5`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0dc] text-[#ed7b22] transition group-hover:bg-[#f47b20] group-hover:text-white">
                  {item.icon}
                </div>

                <h3 className="mt-7 text-xl font-black">
                  {item.title}
                </h3>

                <p className="mt-4 text-sm leading-7 text-[#978575]">
                  {item.description}
                </p>

                <div className="mt-7 flex items-center justify-between border-t border-[#f3e9de] pt-5">
                  <span className="text-xs font-bold tracking-widest text-[#c5a88b]">
                    QUALITY 0{index + 1}
                  </span>
                  <ArrowUpRight
                    size={20}
                    className="text-[#ed7b22] transition group-hover:translate-x-1 group-hover:-translate-y-1"
                  />
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ================= DELIVERY ================= */}

      <section className="px-5 py-24 sm:px-8 lg:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-20">

          <div className="about-reveal">
            <p className="text-sm font-black tracking-[3px] text-[#ed7b22]">
              DELIVERY WITH CARE
            </p>

            <h2 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">
              ความอร่อย
              <br />
              ที่พร้อมเดินทาง
              <span className="text-[#ed7b22]"> ถึงคุณ</span>
            </h2>

            <p className="mt-7 leading-8 text-[#8c7968]">
              ไม่ว่าคุณจะอยู่ที่ไหน เราพร้อมส่งมอบสินค้า
              ด้วยความใส่ใจในทุกขั้นตอน ตั้งแต่การเตรียมสินค้า
              การบรรจุหีบห่อ และการประสานงานด้านการจัดส่ง
              เพื่อให้ลูกค้าได้รับประสบการณ์ที่ดีที่สุด
            </p>

            <div className="mt-9 space-y-5">
              {[
                "บริการจัดส่งสินค้าทั่วประเทศ",
                "ใส่ใจการบรรจุและดูแลสินค้า",
                "สะดวกสบายในการสั่งซื้อออนไลน์",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2
                    size={22}
                    className="shrink-0 text-[#ed7b22]"
                  />
                  <span className="font-semibold text-[#685647]">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <a
              href="/products"
              className="mt-10 inline-flex items-center gap-3 rounded-full bg-[#f47b20] px-8 py-4 font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-1 hover:bg-[#dc6918]"
            >
              เลือกชมสินค้าของเรา
              <ArrowRight size={19} />
            </a>
          </div>

          <div className="about-reveal about-delay-2 relative">
            <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-[#ffe1b9] blur-3xl" />

            <img
              src="https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1200&q=85"
              alt="อาหารพร้อมจัดส่ง"
              className="relative h-[420px] w-full rounded-[35px] object-cover shadow-2xl sm:h-[540px]"
            />

            <div className="absolute -bottom-7 -left-4 flex items-center gap-4 rounded-2xl bg-white p-5 shadow-xl sm:-left-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0dc] text-[#ed7b22]">
                <Truck size={29} />
              </div>
              <div>
                <p className="font-black">Nationwide Delivery</p>
                <p className="mt-1 text-xs text-[#978575]">
                  ส่งมอบความอร่อยทั่วประเทศ
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

              <Footer />
    

    </main>
  );
};

export default About;
