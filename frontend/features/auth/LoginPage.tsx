import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { User as UserType } from "@/types/sipandu.types";
import { sipanduApi } from "@/services/api.service";
import { loginValidationSchema, LoginFormErrors } from "@/schemas/auth.schema";

interface LoginPageProps {
  onLoginSuccess: (user: UserType, token: string) => void;
}

// TODO: Ganti dengan link dokumen Manual Book PDF resmi
const MANUAL_BOOK_PDF_URL =
  "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

const LIGHT_SLIDES = [
  {
    image: "/slide-light-1.jpg",
    badge: "Monitoring & Transparansi",
    title: "Platform Monitoring dan Pengendalian Pembayaran",
    description:
      "Pantau seluruh tahapan proses pembayaran secara terintegrasi dan real-time untuk memastikan transparansi, akurasi data, serta pengendalian yang optimal.",
  },
  {
    image: "/slide-light-2.jpg",
    badge: "Kepatuhan & Akuntabilitas",
    title: "Kepatuhan dan Validasi Dokumen Pembayaran",
    description:
      "Pastikan setiap proses pembayaran memenuhi ketentuan yang berlaku melalui validasi dokumen, pemantauan kelengkapan berkas, dan pencatatan aktivitas yang akuntabel.",
  },
  {
    image: "/slide-light-3.jpg",
    badge: "Tata Kelola Pembayaran",
    title: "Tata Kelola Pembayaran yang Terintegrasi",
    description:
      "Wujudkan pengelolaan pembayaran yang tertib, transparan, dan terukur melalui pemantauan proses, pengendalian risiko, serta koordinasi antarunit kerja.",
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  // Ref for particles canvas (Constellation / Network Effect like particles.js)
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Konfigurasi Partikel & Garis Jaring-jaring (Constellation / Mesh)
    const particleCount = Math.min(Math.floor((width * height) / 12000), 110);
    const connectionDistance = 140;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
    }

    const particles: Particle[] = [];
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.9,
        vy: (Math.random() - 0.5) * 0.9,
        radius: Math.random() * 1.8 + 1.2,
      });
    }

    // Interaktivitas Mouse
    let mouse = { x: -1000, y: -1000, radius: 160 };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Gambar koneksi / garis antar titik partikel (Konstelasi jaring)
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.hypot(dx, dy);

          if (dist < connectionDistance) {
            const alpha = (1 - dist / connectionDistance) * 0.28;
            ctx.strokeStyle = `rgba(30, 41, 59, ${alpha})`; // Garis jaring warna gelap/slate transparan
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }

        // Garis penghubung ke kursor mouse
        const mdx = particles[i].x - mouse.x;
        const mdy = particles[i].y - mouse.y;
        const mDist = Math.hypot(mdx, mdy);
        if (mDist < mouse.radius) {
          const mAlpha = (1 - mDist / mouse.radius) * 0.35;
          ctx.strokeStyle = `rgba(37, 99, 235, ${mAlpha})`; // Aksen biru saat dekat kursor
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      // Gambar titik partikel
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Bounce saat menabrak batas layar
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(30, 41, 59, 0.65)"; // Titik gelap elegan tanpa background pekat
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [formErrors, setFormErrors] = useState<LoginFormErrors>({});
  const [currentSlide, setCurrentSlide] = useState(0);
  const [captchaCode, setCaptchaCode] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  const captchaCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const generateCaptcha = React.useCallback(() => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaCode(code);
    setCaptchaInput("");
    setTimeout(() => {
      const canvas = captchaCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = `rgba(${Math.floor(Math.random() * 150)},${Math.floor(Math.random() * 150)},${Math.floor(Math.random() * 200)},0.45)`;
        ctx.beginPath();
        ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.stroke();
      }
      for (let i = 0; i < 25; i++) {
        ctx.fillStyle = `rgba(100,116,139,0.4)`;
        ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
      }
      ctx.font = "bold 22px monospace";
      ctx.textBaseline = "middle";
      for (let i = 0; i < code.length; i++) {
        ctx.save();
        ctx.translate(18 + i * 24, canvas.height / 2);
        ctx.rotate((Math.random() - 0.5) * 0.4);
        ctx.fillStyle = `rgb(${20 + Math.floor(Math.random() * 60)},${40 + Math.floor(Math.random() * 80)},${120 + Math.floor(Math.random() * 100)})`;
        ctx.fillText(code[i], 0, 0);
        ctx.restore();
      }
    }, 0);
  }, []);

  useEffect(() => {
    generateCaptcha();
  }, [generateCaptcha]);

  // State Lupa Password Flow (Tautan Link Reset via SMTP)
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<"input_email" | "email_sent">("input_email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState("");

  // Auto-play slider setiap 5 detik
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % LIGHT_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % LIGHT_SLIDES.length);
  };

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + LIGHT_SLIDES.length) % LIGHT_SLIDES.length);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = loginValidationSchema.validate({ email, password });
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      setErrorMsg(validation.firstError || "Harap lengkapi formulir login sesuai format yang benar.");
      return;
    }

    if (!captchaInput.trim() || captchaInput.trim().toLowerCase() !== captchaCode.toLowerCase()) {
      setErrorMsg("Kode CAPTCHA tidak sesuai! Silakan coba lagi.");
      generateCaptcha();
      return;
    }

    setFormErrors({});
    setErrorMsg("");

    try {
      setLoading(true);
      const res = await sipanduApi.login({ email, password });

      if (res.success && res.data) {
        onLoginSuccess(res.data.user, res.data.token);
      } else {
        setErrorMsg(res.message || "Email atau password salah!");
      }
    } catch (err: any) {
      setErrorMsg("Gagal terhubung ke server database: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Submit Kirim Tautan Link Reset Password ke Email via SMTP
  const handleRequestResetLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError("Harap masukkan alamat email akun Anda!");
      return;
    }

    try {
      setForgotLoading(true);
      setForgotError("");
      const res = await sipanduApi.forgotPassword(forgotEmail);

      if (res.success) {
        setForgotStep("email_sent");
        setForgotSuccessMsg(
          res.message || "Tautan untuk membuat password baru telah dikirim ke alamat email Anda!"
        );
      } else {
        setForgotError(res.message || "Gagal memproses permintaan reset password.");
      }
    } catch (err: any) {
      setForgotError("Koneksi gagal: " + err.message);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleOpenForgotModal = () => {
    setForgotEmail(email || "");
    setForgotError("");
    setForgotSuccessMsg("");
    setForgotStep("input_email");
    setIsForgotModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-100/50 text-slate-800 flex items-center justify-center p-3 sm:p-5 md:p-8 lg:p-10 relative overflow-hidden font-sans select-none">
      {/* Modern Vibrant Light Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Soft Dynamic Mesh Glow Orbs */}
        <div className="absolute -top-32 -left-32 w-[650px] h-[650px] bg-gradient-to-br from-blue-300/40 via-sky-200/50 to-transparent rounded-full blur-[130px] animate-pulse" style={{ animationDuration: "7s" }}></div>
        <div className="absolute -bottom-40 -right-40 w-[700px] h-[700px] bg-gradient-to-tl from-indigo-300/40 via-purple-200/30 to-transparent rounded-full blur-[140px] animate-pulse" style={{ animationDuration: "9s" }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[850px] bg-blue-100/40 rounded-full blur-[150px]"></div>

        {/* Clean Tech Dots Matrix Pattern */}
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage: "radial-gradient(#94a3b8 1.2px, transparent 1.2px)",
            backgroundSize: "28px 28px",
          }}
        ></div>

        {/* Diagonal Soft Accent Lines */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: "repeating-linear-gradient(45deg, #1e40af 0, #1e40af 1px, transparent 0, transparent 50px)",
          }}
        ></div>
      </div>

      {/* Particles Network / Constellation Canvas Full Screen */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0 w-full h-full"
      />

      {/* Main Container: Slider Gambar Full di KIRI (7 Cols), Form di KANAN (5 Cols) */}
      <div className="w-full max-w-7xl relative z-10 bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-[0_25px_70px_-15px_rgba(15,23,42,0.12),0_0_35px_rgba(59,130,246,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[700px]">

        {/* LEFT COLUMN: Full Background Image Slider Showcase (Lg: 7 cols) */}
        <div className="relative hidden lg:flex lg:col-span-7 flex-col justify-between p-8 xl:p-12 overflow-hidden order-2 lg:order-1 border-r border-slate-200">
          {/* Full Background Slider Images */}
          {LIGHT_SLIDES.map((slide, idx) => (
            <div
              key={idx}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === currentSlide ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
                }`}
              style={{
                transitionProperty: "opacity, transform",
                transitionDuration: "1000ms",
              }}
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover object-center"
              />
              {/* Premium Gradient Overlay agar teks terbaca jelas */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-slate-900/20" />
            </div>
          ))}

          {/* Header Title inside Showcase */}
          <div className="relative z-10 flex items-center justify-between">
            
          </div>

          {/* Bottom Slider Info & Controls Over Full Background */}
          <div className="relative z-10 space-y-5">
            {/* Slider Info Description */}
            <div className="space-y-2 text-left max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600/90 backdrop-blur-md text-white text-xs font-bold shadow-sm">
                <span>{LIGHT_SLIDES[currentSlide].badge}</span>
              </div>
              <h2 className="text-2xl xl:text-3xl font-black text-white tracking-tight drop-shadow-sm">
                {LIGHT_SLIDES[currentSlide].title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed font-medium drop-shadow-sm">
                {LIGHT_SLIDES[currentSlide].description}
              </p>
            </div>

            <div className="pt-4 border-t border-white/20 flex items-center justify-between">
              {/* Dot Indicators */}
              <div className="flex items-center gap-2">
                {LIGHT_SLIDES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentSlide(i)}
                    className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${i === currentSlide
                        ? "w-8 bg-white shadow-md"
                        : "w-2.5 bg-white/40 hover:bg-white/70"
                      }`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="p-2.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white border border-white/30 shadow-sm transition cursor-pointer active:scale-95"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="p-2.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white border border-white/30 shadow-sm transition cursor-pointer active:scale-95"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

        </div>

        <div className="col-span-1 lg:col-span-5 p-8 sm:p-12 xl:p-14 flex flex-col justify-between bg-white order-1 lg:order-2">

          <div className="w-full max-w-md mx-auto my-auto">
            <div className="flex items-center gap-3.5 mb-8">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-white border border-slate-200/90 shadow-md p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                <Image
                  src="/logo-sipanda.png"
                  alt="Logo SIPANDA"
                  width={80}
                  height={80}
                  className="h-full w-full object-contain"
                  priority
                />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-none">
                  SIPANDA
                </h1>
                <p className="text-xs text-slate-500 font-medium mt-1 leading-snug">
                  Sarana Pendukung Operasional Monitoring, Pengendalian, Kepatuhan & Tata Kelola Pembayaran
                </p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Selamat Datang
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                Silakan masuk dengan akun email terdaftar untuk mengakses sistem.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in zoom-in-95 duration-150 shadow-2xs">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold leading-relaxed">{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5 text-xs sm:text-sm" noValidate>
              <div>
                <label className="block font-bold text-slate-800 mb-2">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Mail className={`h-4 w-4 ${formErrors.email ? "text-rose-500" : "text-slate-400"}`} />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.email) {
                        setFormErrors((prev) => ({ ...prev, email: undefined }));
                      }
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder="nama@example.com"
                    className={`w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 border text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white font-semibold transition shadow-2xs ${formErrors.email
                        ? "border-rose-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/10 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                      }`}
                  />
                </div>
                {formErrors.email && (
                  <p className="text-xs text-rose-600 font-medium mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-150">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{formErrors.email}</span>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block font-bold text-slate-800">
                    Password 
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className={`h-4 w-4 ${formErrors.password ? "text-rose-500" : "text-slate-400"}`} />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formErrors.password) {
                        setFormErrors((prev) => ({ ...prev, password: undefined }));
                      }
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder="••••••••"
                    className={`w-full pl-11 pr-11 py-3 rounded-xl bg-slate-50 border text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white font-semibold transition shadow-2xs ${formErrors.password
                        ? "border-rose-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/10 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showPassword ? "Sembunyikan Password" : "Lihat Password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {formErrors.password && (
                  <p className="text-xs text-rose-600 font-medium mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-150">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{formErrors.password}</span>
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Verifikasi Keamanan (CAPTCHA)
                </label>
                <div className="flex items-center gap-2.5 mb-2">
                  <canvas
                    ref={captchaCanvasRef}
                    width={168}
                    height={44}
                    className="rounded-xl border border-slate-200 bg-slate-100 select-none shrink-0"
                  />
                  <button
                    type="button"
                    onClick={generateCaptcha}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-600 transition cursor-pointer"
                    title="Muat ulang CAPTCHA"
                  >
                    Refresh
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Masukkan kode CAPTCHA di atas..."
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm font-bold tracking-widest uppercase transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-sm shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Memverifikasi Autentikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-3 flex justify-center">
              <a
                href={MANUAL_BOOK_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold text-xs transition cursor-pointer active:scale-[0.98]"
              >
                <BookOpen className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <span>Buku Panduan</span>
              </a>
            </div>
          </div>
          <div className="text-center pt-6 text-xs text-slate-400">
            &copy; {new Date().getFullYear()} SIPANDA
          </div>
        </div>
      </div>
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-150 text-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">Lupa Password Akun</h3>
                  <p className="text-[11px] text-slate-500">Kirim tautan buat password baru ke email</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                ✕
              </button>
            </div>
            {forgotError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span className="font-semibold">{forgotError}</span>
              </div>
            )}
            {forgotStep === "input_email" && (
              <form onSubmit={handleRequestResetLinkSubmit} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Alamat Email Terdaftar <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="nama@example.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 font-semibold"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                    Sistem akan mengirimkan pesan email SMTP yang memuat tautan aman untuk membuat kata sandi baru.
                  </p>
                </div>
                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition flex items-center gap-2 shadow-md shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    {forgotLoading ? (
                      <>
                        <div className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Mengirim Tautan...</span>
                      </>
                    ) : (
                      <>
                        <span>Kirim Tautan Reset</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
            {forgotStep === "email_sent" && (
              <div className="py-4 text-center space-y-4 animate-in fade-in duration-150">
                <div className="w-14 h-14 bg-blue-50 border border-blue-200 rounded-full flex items-center justify-center mx-auto text-blue-600">
                  <Mail className="h-7 w-7" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-base">Tautan Reset Telah Dikirim!</h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-sm mx-auto">
                    Kami telah mengirimkan tautan pembuatan password baru ke alamat email:
                  </p>
                  <p className="text-xs font-bold text-blue-700 mt-1">{forgotEmail}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] text-left space-y-1">
                  <p>• Periksa kotak masuk (Inbox) atau folder Spam pada email Anda.</p>
                  <p>• Buka email dan klik tautan untuk melanjutkan pembuatan kata sandi baru.</p>
                  <p>• Tautan berlaku selama <strong>15 menit</strong> sejak dikirimkan.</p>
                </div>
                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setForgotStep("input_email")}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                  >
                    ← Kirim ke email lain
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition font-bold text-xs cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};
