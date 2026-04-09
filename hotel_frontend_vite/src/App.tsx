import { useEffect, useState, useRef, useCallback } from "react";
import robot from "./assets/robot-new.png";

// ===================== TYPES =====================
interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info" | "default";
}

interface HotelImage {
  id: number;
  image: string;
}

interface Hotel {
  id: number;
  name: string;
  city: string;
  price_per_night: number;
  rating: number;
  total_rooms: number;
  amenities: string;
  image?: string;
  images?: HotelImage[];
}

interface Booking {
  id: number;
  hotel: number;
  hotel_name: string;
  name: string;
  check_in: string;
  check_out: string;
  guests: number;
  rooms: number;
  status: string;
  total_days: number;
  total_price: number;
  final_price: number;
  price_per_night: number;
  gst: number;
}

interface Review {
  id: number;
  hotel: number;
  booking: number;
  rating: number;
  comment: string;
  user_name: string;
  photo?: string;
}

interface ConfirmedBooking {
  hotel_name: string;
  name: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_days: number;
  total_price: number;
  final_price: number;
  gst: number;
}

interface ReviewHotel {
  id: number;
  name: string;
  bookingId: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

// ===================== TOAST SYSTEM =====================
function ToastContainer({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl
            text-white text-sm font-medium min-w-[260px] max-w-xs
            transition-all duration-500 animate-slide-in
            ${t.type === "success" ? "bg-emerald-500" :
              t.type === "error" ? "bg-red-500" :
              t.type === "info" ? "bg-blue-500" : "bg-gray-700"}`}
        >
          <span className="text-lg">
            {t.type === "success" ? "✅" : t.type === "error" ? "❌" : t.type === "info" ? "ℹ️" : "🔔"}
          </span>
          <span className="flex-1">{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((message: string, type: Toast["type"] = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);
  return { toasts, toast };
}

// ===================== AMENITIES CONFIG =====================
const AMENITY_ICONS: Record<string, { icon: string; label: string }> = {
  wifi: { icon: "📶", label: "WiFi" },
  pool: { icon: "🏊", label: "Pool" },
  parking: { icon: "🅿️", label: "Parking" },
  ac: { icon: "❄️", label: "AC" },
  gym: { icon: "💪", label: "Gym" },
  restaurant: { icon: "🍽️", label: "Restaurant" },
  spa: { icon: "💆", label: "Spa" },
  bar: { icon: "🍸", label: "Bar" },
};

// ===================== AI REVIEW SUMMARY MODAL =====================
interface AISummaryModalProps {
  hotel: Hotel | null;
  reviews: Review[];
  onClose: () => void;
  darkMode: boolean;
}

function AISummaryModal({ hotel, reviews, onClose, darkMode }: AISummaryModalProps) {
  const [summary, setSummary] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hotel) return;
    const hotelReviews = reviews.filter((r) => Number(r.hotel) === Number(hotel.id));

    if (hotelReviews.length === 0) {
      setSummary("No reviews available to summarize yet.");
      setLoading(false);
      return;
    }

    const reviewText = hotelReviews
      .map((r, i) => `Review ${i + 1}: Rating: ${r.rating}/5. Comment: "${r.comment || "No comment"}"`)
      .join("\n");

    const prompt = `You are a helpful hotel assistant. Summarize the following guest reviews for "${hotel.name}" in 3-4 sentences. Highlight the overall sentiment, key positives, and any common concerns. Be concise and friendly.\n\nReviews:\n${reviewText}`;

    const fetchSummary = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/claude/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1000,
            messages: [{ role: "user", content: prompt }],
          }),
        });
        const data = await response.json();
        const text = data.content?.find((b: { type: string; text?: string }) => b.type === "text")?.text || "Unable to generate summary.";
        setSummary(text);
      } catch {
        setError("Failed to generate summary. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [hotel, reviews]);

  if (!hotel) return null;

  const hotelReviews = reviews.filter((r) => Number(r.hotel) === Number(hotel.id));
  const avgRating = hotelReviews.length
    ? (hotelReviews.reduce((s, r) => s + r.rating, 0) / hotelReviews.length).toFixed(1)
    : 0;

  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div
        className={`rounded-2xl shadow-2xl w-full max-w-md overflow-hidden ${darkMode ? "bg-gray-800 text-white" : "bg-white"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-purple-500 to-indigo-500 p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-white text-xl font-bold flex items-center gap-2">
                <img src={robot} className="w-6 h-6 animate-spin-slow blink bounce-soft hover:scale-110 transition" alt="robot" />
                AI Review Summary
              </h2>
              <p className="text-purple-100 text-sm mt-0.5">{hotel.name}</p>
            </div>
            <button onClick={onClose} className="text-white text-2xl font-bold hover:text-purple-200 transition leading-none">✕</button>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <span className="text-yellow-300 text-lg">★</span>
            <span className="text-white font-bold">{avgRating}</span>
            <span className="text-purple-200 text-sm">
              · {hotelReviews.length} review{hotelReviews.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
              <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                AI is reading the reviews...
              </p>
            </div>
          ) : error ? (
            <p className="text-red-500 text-sm text-center py-6">{error}</p>
          ) : (
            <div>
              <div className={`rounded-xl p-4 text-sm leading-relaxed ${darkMode ? "bg-gray-700 text-gray-200" : "bg-purple-50 text-gray-700"}`}>
                <p className="font-semibold text-purple-600 mb-2 text-xs uppercase tracking-wide">Summary</p>
                <p>{summary}</p>
              </div>
              <p className={`text-xs mt-3 text-center ${darkMode ? "text-gray-500" : "text-gray-400"}`}>
                Generated by AI · Based on {hotelReviews.length} review{hotelReviews.length !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </div>

        <div className={`px-5 pb-5 border-t ${darkMode ? "border-gray-700" : "border-gray-100"}`}>
          <button onClick={onClose} className="w-full mt-4 bg-purple-500 text-white font-bold py-2.5 rounded-xl hover:bg-purple-600 transition">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ===================== REVIEWS MODAL =====================
interface ReviewsModalProps {
  hotel: Hotel | null;
  reviews: Review[];
  onClose: () => void;
  onWriteReview: (hotel: Hotel) => void;
  darkMode: boolean;
  onAISummary: (hotel: Hotel) => void;
}

function ReviewsModal({ hotel, reviews, onClose, onWriteReview, darkMode, onAISummary }: ReviewsModalProps) {
  if (!hotel) return null;

  const hotelReviews = reviews.filter((r) => Number(r.hotel) === Number(hotel.id));
  const reviewCount = hotelReviews.length;
  const avgRating = hotelReviews.length > 0
    ? (hotelReviews.reduce((s, r) => s + r.rating, 0) / hotelReviews.length).toFixed(1)
    : 0;

  const counts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: hotelReviews.filter((r) => Math.round(r.rating) === star).length,
  }));
  const total = hotelReviews.length || 1;

  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div
        className={`rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden ${darkMode ? "bg-gray-800 text-white" : "bg-white"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-yellow-400 to-orange-400 p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-gray-900 text-xl font-bold">{hotel.name}</h2>
              <p className="text-gray-700 text-sm">{hotel.city}</p>
            </div>
            <button onClick={onClose} className="text-gray-800 text-2xl font-bold hover:text-gray-600 transition leading-none">✕</button>
          </div>

          {hotelReviews.length > 0 ? (
            <div className="mt-4 flex gap-4 items-start">
              <div className="text-center">
                <div className="text-5xl font-black text-gray-900">{avgRating}</div>
                <div className="text-yellow-600 text-lg">{"★".repeat(Math.round(Number(avgRating)))}</div>
                <div className="text-gray-700 text-xs">{reviewCount} review{reviewCount !== 1 ? "s" : ""}</div>
              </div>
              <div className="flex-1 space-y-1 pt-1">
                {counts.map(({ star, count }) => (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="text-gray-800 w-3">{star}</span>
                    <span className="text-yellow-600 text-xs">★</span>
                    <div className="flex-1 bg-black/20 rounded-full h-2 overflow-hidden">
                      <div className="bg-gray-900 h-full rounded-full transition-all duration-500" style={{ width: `${(count / total) * 100}%` }} />
                    </div>
                    <span className="text-gray-700 w-3 text-right">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-gray-700 text-sm">No reviews yet — be the first!</p>
          )}
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-3">
          {hotelReviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <span className="text-5xl mb-3">💬</span>
              <p className="text-base font-medium">No reviews yet</p>
              <p className="text-sm mt-1">Share your experience!</p>
            </div>
          ) : (
            hotelReviews.map((review, idx) => (
              <div key={idx} className={`rounded-xl p-4 border ${darkMode ? "bg-gray-700 border-gray-600" : "bg-gray-50 border-gray-200"}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
                      {(review.user_name || "G")[0].toUpperCase()}
                    </div>
                    <span className={`font-semibold text-sm ${darkMode ? "text-white" : "text-gray-800"}`}>
                      {review.user_name || "Guest"}
                    </span>
                  </div>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span key={i} className={`text-base ${i <= Math.round(review.rating) ? "text-yellow-400" : "text-gray-300"}`}>★</span>
                    ))}
                  </div>
                </div>
                {review.comment && (
                  <p className={`text-sm leading-relaxed ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                    "{review.comment}"
                  </p>
                )}
                {review.photo && (
                  <img src={review.photo} alt="review" className="mt-2 w-full h-32 object-cover rounded-lg" />
                )}
              </div>
            ))
          )}
        </div>

        <div className={`p-4 border-t ${darkMode ? "border-gray-700" : "border-gray-200"} space-y-2`}>
          {hotelReviews.length > 0 && (
            <button
              onClick={() => { onClose(); onAISummary(hotel); }}
              className="w-full bg-purple-500 text-white font-bold py-2.5 rounded flex items-center justify-center gap-2"
            >
              <img src={robot} className="w-6 h-6 animate-spin-slow blink bounce-soft hover:scale-110 transition" alt="robot" />
              AI Summary
            </button>
          )}
          <button
            onClick={() => { onClose(); onWriteReview(hotel); }}
            className="w-full bg-yellow-400 text-gray-900 font-bold py-2.5 rounded-xl hover:bg-yellow-300 transition"
          >
            ✍️ Write a Review
          </button>
        </div>
      </div>
    </div>
  );
}

// ===================== BOOKING CONFIRMATION CARD =====================
function BookingConfirmation({ booking, onClose }: { booking: ConfirmedBooking | null; onClose: () => void }) {
  if (!booking) return null;
  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="bg-emerald-500 p-6 text-center">
          <div className="text-5xl mb-2">🎉</div>
          <h2 className="text-white text-2xl font-bold">Booking Confirmed!</h2>
          <p className="text-emerald-100 text-sm mt-1">Your reservation is ready</p>
        </div>
        <div className="p-5 space-y-3 text-sm">
          {[
            { label: "Hotel", value: booking.hotel_name },
            { label: "Guest", value: booking.name },
            { label: "Check-in", value: booking.check_in },
            { label: "Check-out", value: booking.check_out },
            { label: "Guests", value: booking.guests },
            { label: "Nights", value: booking.total_days },
            { label: `GST (${booking.gst}%)`, value: `₹ ${(booking.final_price - booking.total_price).toLocaleString()}` },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between border-b pb-2">
              <span className="text-gray-500">{label}</span>
              <span className="font-semibold">{value}</span>
            </div>
          ))}
          <div className="flex justify-between pt-1">
            <span className="text-gray-800 font-bold text-base">Total</span>
            <span className="text-emerald-600 font-bold text-base">₹ {booking.final_price?.toLocaleString()}</span>
          </div>
        </div>
        <div className="px-5 pb-5">
          <button onClick={onClose} className="w-full bg-emerald-500 text-white py-2.5 rounded-xl font-semibold hover:bg-emerald-600 transition">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

// ===================== CALENDAR VIEW =====================
function CalendarView({ bookings, darkMode }: { bookings: Booking[]; darkMode: boolean }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  const getBookingForDay = (day: number): Booking | undefined => {
    const date = new Date(year, month, day);
    return bookings.find((b) => {
      if (b.status === "Cancelled") return false;
      const ci = new Date(b.check_in);
      const co = new Date(b.check_out);
      return date >= ci && date < co;
    });
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className={`rounded-2xl shadow-lg p-5 mb-10 ${darkMode ? "bg-gray-800" : "bg-white"}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">📅 Booking Calendar</h2>
        <div className="flex items-center gap-2">
          <button onClick={() => setCurrentMonth(new Date(year, month - 1))} className={`px-3 py-1 rounded-lg text-sm ${darkMode ? "bg-gray-700 hover:bg-gray-600" : "bg-gray-100 hover:bg-gray-200"}`}>‹</button>
          <span className="font-semibold text-sm w-36 text-center">{monthNames[month]} {year}</span>
          <button onClick={() => setCurrentMonth(new Date(year, month + 1))} className={`px-3 py-1 rounded-lg text-sm ${darkMode ? "bg-gray-700 hover:bg-gray-600" : "bg-gray-100 hover:bg-gray-200"}`}>›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => (
          <div key={d} className="font-semibold py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (!day) return <div key={idx} />;
          const booking = getBookingForDay(day);
          const booked = !!booking;
          const today = new Date();
          const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
          return (
            <div
              key={idx}
              title={booked ? `${booking?.hotel_name} — ${booking?.name}` : ""}
              className={`relative text-xs py-1.5 rounded-lg text-center cursor-default transition
                ${booked ? "bg-blue-500 text-white font-bold" : darkMode ? "text-gray-300 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}
                ${isToday && !booked ? "ring-2 ring-blue-400 font-bold" : ""}`}
            >
              {day}
              {booked && <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-white rounded-full" />}
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-500 rounded" /> Booked</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 border-2 border-blue-400 rounded" /> Today</div>
      </div>
    </div>
  );
}

// ===================== STATS SECTION =====================
function StatsSection({ bookings, darkMode }: { bookings: Booking[]; darkMode: boolean }) {
  const active = bookings.filter((b) => b.status !== "Cancelled");
  const totalSpent = active.reduce((sum, b) => sum + (b.final_price || 0), 0);
  const totalNights = active.reduce((sum, b) => sum + (b.total_days || 0), 0);
  const hotelNames = active.map((b) => b.hotel_name);
  const favoriteHotel = hotelNames.length
    ? hotelNames.sort((a, b) => hotelNames.filter((v) => v === b).length - hotelNames.filter((v) => v === a).length)[0]
    : "—";

  const stats = [
    { icon: "💰", label: "Total Spent", value: `₹ ${totalSpent.toLocaleString()}` },
    { icon: "🌙", label: "Nights Stayed", value: totalNights },
    { icon: "📋", label: "Total Bookings", value: bookings.length },
    { icon: "⭐", label: "Favourite Hotel", value: favoriteHotel, small: true },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
      {stats.map((s, i) => (
        <div key={i} className={`rounded-2xl shadow p-4 flex flex-col gap-1 ${darkMode ? "bg-gray-800" : "bg-white"}`}>
          <span className="text-2xl">{s.icon}</span>
          <p className="text-gray-500 text-xs">{s.label}</p>
          <p className={`font-bold ${s.small ? "text-sm" : "text-xl"} ${darkMode ? "text-white" : "text-gray-800"}`}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}

// ===================== FLOATING CHATBOT =====================
function FloatingChatbot({ hotels, darkMode }: { hotels: Hotel[]; darkMode: boolean }) {
  const [open, setOpen] = useState<boolean>(false);
  const [animate, setAnimate] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "Hi! 👋 I'm your hotel assistant. Ask me anything — find hotels, compare prices, or get recommendations!" }
  ]);
  const [input, setInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [unread, setUnread] = useState<number>(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setUnread(0);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [open, messages]);

  const hotelContext = hotels.map(h =>
    `${h.name} (${h.city}) - Rs${h.price_per_night}/night, Rating: ${h.rating}`
  ).join("\n");

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const newMessages: ChatMessage[] = [...messages, { role: "user", text }];
    setMessages(newMessages);
    setLoading(true);

    const systemPrompt = `You are a helpful hotel booking assistant for a hotel dashboard app in India.
You have access to these hotels:\n${hotelContext}\n
Help users find hotels, compare options, answer booking questions, and give travel tips.
Be friendly, concise, and use Rs for prices. Keep replies under 100 words.`;

    try {
      const res = await fetch("http://127.0.0.1:8000/api/claude/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: newMessages
            .filter(m => m.role === "user" || m.role === "assistant")
            .map(m => ({ role: m.role, content: m.text }))
            .filter((m, i, arr) => {
              if (i === 0) return m.role === "user";
              return m.role !== arr[i - 1].role;
            }),
        }),
      });
      const data = await res.json();
      const reply: string = data.content?.find((b: { type: string; text?: string }) => b.type === "text")?.text || "Sorry, I could not respond.";
      setMessages(prev => [...prev, { role: "assistant", text: reply }]);
      if (!open) setUnread(u => u + 1);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", text: "Sorry, something went wrong. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open && (
        <div
          className={`fixed bottom-24 right-5 z-[9998] w-80 rounded-2xl shadow-2xl flex flex-col overflow-hidden
            ${darkMode ? "bg-gray-800 text-white" : "bg-white"}`}
          style={{ height: "440px" }}
        >
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-lg">🤖</div>
              <div>
                <p className="text-white font-bold text-sm">Hotel Assistant</p>
                <p className="text-blue-100 text-xs">Powered by AI</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-white text-xl font-bold hover:text-blue-200">✕</button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] px-3 py-2 rounded-xl text-sm leading-relaxed
                  ${m.role === "user"
                    ? "bg-blue-500 text-white rounded-br-sm"
                    : darkMode ? "bg-gray-700 text-gray-100 rounded-bl-sm" : "bg-gray-100 text-gray-800 rounded-bl-sm"
                  }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className={`px-3 py-2 rounded-xl rounded-bl-sm text-sm ${darkMode ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"}`}>
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className={`p-3 border-t ${darkMode ? "border-gray-700" : "border-gray-200"} flex gap-2`}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Ask about hotels..."
              className={`flex-1 text-sm px-3 py-2 rounded-xl border outline-none
                ${darkMode ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" : "border-gray-300"}`}
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="w-9 h-9 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white rounded-xl flex items-center justify-center transition font-bold text-sm"
            >
              &gt;
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(o => !o)}
        onMouseEnter={() => {
          setAnimate(true);
          setTimeout(() => setAnimate(false), 700);
        }}
        className="fixed bottom-5 right-5 z-[9998] w-32 h-32 rounded-full flex items-center justify-center"
      >
        {open ? (
          <span className="text-white text-xl font-bold bg-blue-500 w-14 h-14 rounded-full flex items-center justify-center">✕</span>
        ) : (
          <div className={animate ? "animate-bounce-once" : ""}>
            <img
              src={robot}
              alt="AI Assistant"
              className={`w-20 h-20 object-contain transition duration-300 ${animate ? "animate-blink-once" : ""}`}
            />
          </div>
        )}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs font-bold flex items-center justify-center text-white">
            {unread}
          </span>
        )}
      </button>
    </>
  );
}

// ===================== MAIN APP =====================
function App() {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { toasts, toast } = useToast();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBooking | null>(null);

  const [name, setName] = useState<string>("");
  const [checkIn, setCheckIn] = useState<string>("");
  const [checkOut, setCheckOut] = useState<string>("");
  const [guests, setGuests] = useState<string>("");
  const [availableRooms, setAvailableRooms] = useState<number | null>(null);

  const [cityFilter, setCityFilter] = useState<string>("");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [sortType, setSortType] = useState<string>("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>("all");

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [ImageIndexes, setImageIndexes] = useState<Record<number, number>>({});

  const [reviewsModalHotel, setReviewsModalHotel] = useState<Hotel | null>(null);
  const [selectedHotelId, setSelectedHotelId] = useState<number | null>(null);

  const [aiSummaryHotel, setAiSummaryHotel] = useState<Hotel | null>(null);

  const getBookingStatus = (booking: Booking): string => {
    if (booking.status === "cancelled") return "Booking Cancelled";
    if (booking.status === "completed") return "Completed";

    const today = new Date();
    const ci = new Date(booking.check_in);
    const co = new Date(booking.check_out);
    today.setHours(0, 0, 0, 0);
    ci.setHours(0, 0, 0, 0);
    co.setHours(0, 0, 0, 0);

    if (today < ci) return "Confirmed";
    if (today >= ci && today <= co) return "Checked-in";
    return "Completed";
  };

  const [wishlist, setWishlist] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("wishlist") || "[]");
    } catch {
      return [];
    }
  });

  const removeFromWishlist = (hotelId: number) => {
    const updated = wishlist.filter((id) => id !== hotelId);
    setWishlist(updated);
    localStorage.setItem("wishlist", JSON.stringify(updated));
  };

  const [showReviewForm, setShowReviewForm] = useState<boolean>(false);
  const [reviewHotel, setReviewHotel] = useState<ReviewHotel | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>("");
  const [reviewPhoto, setReviewPhoto] = useState<File | null>(null);
  const [reviewPhotoPreview, setReviewPhotoPreview] = useState<string | null>(null);
  const [reviewerName, setReviewerName] = useState<string>("");

  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>("hotels");

  const calcNights = (): number => {
    if (!checkIn || !checkOut) return 0;
    const diff = (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : 0;
  };
  const nights = calcNights();
  const rooms = guests ? Math.ceil(parseInt(guests) / 2) : 0;
  const basePrice = selectedHotel ? nights * rooms * selectedHotel.price_per_night : 0;
  const gstAmount = Math.round(basePrice * 0.18);
  const totalPrice = basePrice + gstAmount;

  const fetchBookings = () => {
    let url = "http://127.0.0.1:8000/api/bookings/";
    if (selectedHotelId) url += `?hotel_id=${selectedHotelId}`;
    fetch(url)
      .then((res) => res.json())
      .then((data: Booking[]) => setBookings(data))
      .catch(() => toast("Failed to fetch bookings", "error"));
  };

  const fetchReviews = () => {
    fetch("http://127.0.0.1:8000/api/reviews/")
      .then((res) => res.json())
      .then((data: Review[]) => setReviews(data))
      .catch(console.error);
  };

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/hotels/")
      .then((res) => res.json())
      .then((data: Hotel[]) => setHotels(data))
      .catch(() => toast("Failed to fetch hotels", "error"));
    fetchBookings();
    fetchReviews();
  }, []);

  useEffect(() => {
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  const toggleWishlist = (hotelId: number) => {
    let updated: number[];
    if (wishlist.includes(hotelId)) {
      updated = wishlist.filter((id) => id !== hotelId);
    } else {
      updated = [...wishlist, hotelId];
      toast("Added to wishlist ❤️", "success");
    }
    setWishlist(updated);
    localStorage.setItem("wishlist", JSON.stringify(updated));
  };

  const handleBooking = async () => {
    if (!name || !checkIn || !checkOut || !guests) { toast("Please fill all fields", "error"); return; }
    if (parseInt(guests) < 1) { toast("At least 1 guest required", "error"); return; }
    if (checkIn > checkOut) { toast("Check-out must be after check-in", "error"); return; }
    try {
      const res = await fetch("http://127.0.0.1:8000/api/book/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotel: selectedHotel!.id, name, check_in: checkIn, check_out: checkOut, guests: parseInt(guests) }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error || "Booking failed", "error"); return; }
      setConfirmedBooking({
        ...data,
        hotel_name: data.hotel_name || selectedHotel!.name,
        name: data.name || name,
        check_in: data.check_in || checkIn,
        check_out: data.check_out || checkOut,
        guests: data.guests || parseInt(guests),
        total_days: data.total_days || nights,
        total_price: data.total_price || basePrice,
        final_price: data.final_price || totalPrice,
        gst: data.gst ?? 18,
      });
      setSelectedHotel(null);
      setName(""); setCheckIn(""); setCheckOut(""); setGuests(""); setAvailableRooms(null);
      fetchBookings();
    } catch {
      toast("Server Error", "error");
    }
  };

  const handleCancel = async (id: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/book/cancel/${id}/`, { method: "PUT" });
      if (!res.ok) { toast("Cancel failed", "error"); return; }
      toast("Booking cancelled", "info");
      fetchBookings();
    } catch {
      toast("Server error", "error");
    }
  };

  const handleCheckout = async (id: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/early-checkout/${id}/`, { method: "POST" });
      if (!res.ok) { toast("Checkout failed", "error"); return; }
      toast("Checked out successfully", "success");
      fetchBookings();
    } catch {
      toast("Server error", "error");
    }
  };

  const checkAvailability = async (checkInVal: string, checkOutVal: string) => {
    if (!selectedHotel || !checkInVal || !checkOutVal) return;
    try {
      const res = await fetch("http://127.0.0.1:8000/api/check-availability/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotel: selectedHotel.id, check_in: checkInVal, check_out: checkOutVal }),
      });
      const contentType = res.headers.get("content-type");
      if (!contentType?.includes("application/json")) { setAvailableRooms(null); return; }
      const data = await res.json();
      setAvailableRooms(data.available_rooms);
    } catch {
      setAvailableRooms(null);
    }
  };

  const getHotelImages = (hotel: Hotel): string[] => {
    const images = (hotel.images || []).map((img) => img.image);
    if (hotel.image && !images.includes(hotel.image)) images.push(hotel.image);
    return images;
  };

  const uniqueCities = [...new Set(hotels.map((h) => h.city))];
  const filteredCities = uniqueCities.filter((c) => c.toLowerCase().includes(cityFilter.toLowerCase()));

  const filteredHotels = hotels.filter((hotel) => {
    const matchCity = cityFilter === "" || hotel.city.toLowerCase().includes(cityFilter.toLowerCase());
    const matchPrice = (!minPrice || hotel.price_per_night >= Number(minPrice)) && (!maxPrice || hotel.price_per_night <= Number(maxPrice));
    return matchCity && matchPrice;
  });

  const sortedHotels = [...filteredHotels].sort((a, b) => {
    if (sortType === "low") return a.price_per_night - b.price_per_night;
    if (sortType === "high") return b.price_per_night - a.price_per_night;
    return 0;
  });

  const wishlistHotels = hotels.filter((h) => wishlist.includes(h.id));

  const filteredBookings = bookings.filter((b) => {
    const status = getBookingStatus(b);
    if (bookingStatusFilter === "active") return status !== "Cancelled";
    if (bookingStatusFilter === "cancelled") return status === "Cancelled";
    return true;
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const renderStars = (rating: number) => (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((i) => {
        const isFull = i <= Math.floor(rating);
        const isHalf = i === Math.ceil(rating) && rating % 1 !== 0;
        return (
          <div key={i} className="relative text-xl">
            <span className="text-gray-300">★</span>
            {isFull && <span className="absolute left-0 top-0 text-yellow-400">★</span>}
            {isHalf && <span className="absolute left-0 top-0 text-yellow-400 overflow-hidden" style={{ width: "50%" }}>★</span>}
          </div>
        );
      })}
    </div>
  );

  const inputCls = `border p-2 w-full rounded-lg ${darkMode ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" : ""}`;

  const HotelGrid = ({ hotelList }: { hotelList: Hotel[] }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {hotelList.length === 0 ? (
        <p className="text-center text-gray-500 col-span-3">No hotels found ❌</p>
      ) : (
        hotelList.map((hotel) => {
          const allImages = getHotelImages(hotel);
          const currentIndex = ImageIndexes[hotel.id] ?? 0;
          const hotelReviews = reviews.filter((r) => Number(r.hotel) === Number(hotel.id));
          const isWishlisted = wishlist.includes(hotel.id);
          const amenities: string[] = hotel.amenities ? JSON.parse(hotel.amenities) : [];
          const avgRating = hotelReviews.length
            ? (hotelReviews.reduce((s, r) => s + r.rating, 0) / hotelReviews.length).toFixed(1)
            : hotel.rating;

          return (
            <div key={hotel.id} className={`rounded-2xl shadow-lg overflow-hidden transform transition duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl hover:scale-105 relative ${darkMode ? "bg-gray-800" : "bg-white"}`}>
              <div className="overflow-hidden relative">
                {allImages.length > 0 ? (
                  <>
                    <img src={allImages[currentIndex]} alt={hotel.name}
                      className="w-full h-48 object-cover cursor-pointer transition duration-300 hover:scale-110"
                      onClick={() => setSelectedImage(allImages[currentIndex])} />
                    {allImages.length > 1 && (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); setImageIndexes((prev) => ({ ...prev, [hotel.id]: currentIndex === 0 ? allImages.length - 1 : currentIndex - 1 })); }}
                          className="absolute left-1 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-black/70 text-lg">‹</button>
                        <button onClick={(e) => { e.stopPropagation(); setImageIndexes((prev) => ({ ...prev, [hotel.id]: currentIndex === allImages.length - 1 ? 0 : currentIndex + 1 })); }}
                          className="absolute right-1 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-black/70 text-lg">›</button>
                        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
                          {allImages.map((_, i) => (
                            <button key={i} onClick={(e) => { e.stopPropagation(); setImageIndexes((prev) => ({ ...prev, [hotel.id]: i })); }}
                              className={`w-2 h-2 rounded-full transition ${i === currentIndex ? "bg-white" : "bg-white/50"}`} />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-400 text-4xl">🏨</span>
                  </div>
                )}

                <button onClick={(e) => { e.stopPropagation(); setReviewsModalHotel(hotel); }}
                  className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm hover:bg-black/80 text-white text-xs font-semibold px-2.5 py-1.5 rounded-full transition hover:scale-105 z-20">
                  <span className="text-yellow-400">★</span>
                  <span>{avgRating}</span>
                  <span className="text-white/60">·</span>
                  <span className="text-white/80">{hotelReviews.length} review{hotelReviews.length !== 1 ? "s" : ""}</span>
                </button>

                <button onClick={(e) => { e.stopPropagation(); toggleWishlist(hotel.id); }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur flex items-center justify-center shadow hover:scale-110 transition text-lg z-20">
                  {isWishlisted ? "❤️" : "🤍"}
                </button>
              </div>

              <div className={`p-5 ${darkMode ? "text-gray-100" : ""}`}>
                <h2 className="text-xl font-bold">{hotel.name}</h2>
                <p className={darkMode ? "text-gray-400" : "text-gray-500"}>{hotel.city}</p>
                <div className="flex items-center gap-1 mt-1">
                  {renderStars(Number(avgRating))}
                  <span className={`text-sm ml-1 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>({avgRating})</span>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {amenities.map((key) => AMENITY_ICONS[key] && (
                    <span key={key} className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${darkMode ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-600"}`}>
                      {AMENITY_ICONS[key].icon} {AMENITY_ICONS[key].label}
                    </span>
                  ))}
                </div>
                <p className="text-green-600 font-semibold mt-2">₹ {hotel.price_per_night} <span className="text-xs text-gray-400 font-normal">/ night</span></p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => { setSelectedHotel(hotel); setAvailableRooms(null); }}
                    className="flex-1 bg-blue-500 text-white py-2 rounded-lg transition duration-300 hover:bg-blue-600 hover:shadow-lg text-sm font-semibold">
                    Book Now
                  </button>
                  <a href={`https://www.google.com/maps/search/${encodeURIComponent(hotel.name + " " + hotel.city)}`}
                    target="_blank" rel="noreferrer"
                    className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-lg hover:bg-gray-200 transition text-lg" title="View on Map">
                    📍
                  </a>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      <style>{`
        @keyframes slide-in { from { transform: translateX(110%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        .animate-slide-in { animation: slide-in 0.35s cubic-bezier(.4,0,.2,1); }
      `}</style>

      <ToastContainer toasts={toasts} />

      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Hotel Dashboard 🏨</h1>
          <button onClick={() => setDarkMode(!darkMode)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition shadow ${darkMode ? "bg-yellow-400 text-gray-900 hover:bg-yellow-300" : "bg-gray-800 text-white hover:bg-gray-700"}`}>
            {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
          </button>
        </div>

        <div className={`flex flex-wrap gap-2 mb-8 p-1 rounded-2xl w-fit ${darkMode ? "bg-gray-800" : "bg-gray-200"}`}>
          {[
            { id: "hotels", label: "🏨 Hotels" },
            { id: "wishlist", label: `❤️ Wishlist (${wishlist.length})` },
            { id: "bookings", label: `📋 Bookings (${bookings.length})` },
            { id: "calendar", label: "📅 Calendar" },
            { id: "stats", label: "📊 Stats" },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition
                ${activeTab === tab.id ? "bg-blue-500 text-white shadow" : darkMode ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "hotels" && (
          <>
            <div className="mb-6 grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="relative" ref={dropdownRef}>
                <input placeholder="Search city..." value={cityFilter}
                  onChange={(e) => { setCityFilter(e.target.value); setShowDropdown(true); }}
                  onFocus={() => setShowDropdown(true)} className={inputCls} />
                {showDropdown && filteredCities.length > 0 && (
                  <div className={`absolute border w-full mt-1 rounded shadow z-10 ${darkMode ? "bg-gray-800 border-gray-600" : "bg-white"}`}>
                    {filteredCities.map((city, i) => (
                      <div key={i} onClick={() => { setCityFilter(city); setShowDropdown(false); }}
                        className={`p-2 cursor-pointer ${darkMode ? "hover:bg-gray-700 text-white" : "hover:bg-gray-200"}`}>{city}</div>
                    ))}
                  </div>
                )}
              </div>
              <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className={inputCls} />
              <input type="number" placeholder="Min Price" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className={inputCls} />
              <input type="number" placeholder="Max Price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={inputCls} />
              <select value={sortType} onChange={(e) => setSortType(e.target.value)}
                className={`border p-2 rounded-lg ${darkMode ? "bg-gray-700 border-gray-600 text-white" : ""}`}>
                <option value="">Sort By</option>
                <option value="low">Price Low → High</option>
                <option value="high">Price High → Low</option>
              </select>
            </div>
            <HotelGrid hotelList={sortedHotels} />
          </>
        )}

        {activeTab === "wishlist" && (
          <>
            <h2 className="text-2xl font-bold mb-6">❤️ Your Wishlist</h2>
            {wishlistHotels.length === 0 ? (
              <div className="text-center py-20 text-gray-400">
                <div className="text-6xl mb-4">🤍</div>
                <p className="text-lg">No saved hotels yet.</p>
                <p className="text-sm mt-1">Click the heart on any hotel card to save it!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {wishlistHotels.map((hotel) => (
                  <div key={hotel.id} className={`rounded-xl shadow p-4 relative ${darkMode ? "bg-gray-800 text-white" : "bg-white"}`}>
                    <button onClick={() => removeFromWishlist(hotel.id)} className="absolute top-2 right-2 text-red-500 text-xl">❌</button>
                    <h2 className="text-lg font-bold">{hotel.name}</h2>
                    <p className="text-gray-500">{hotel.city}</p>
                    <p className="text-yellow-500 mt-1">⭐ {hotel.rating || 0}</p>
                    <p className="text-green-600 font-semibold mt-1">₹ {hotel.price_per_night}/night</p>
                    <button onClick={() => { setSelectedHotel(hotel); setAvailableRooms(null); setActiveTab("hotels"); }}
                      className="mt-3 w-full bg-blue-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition">
                      Book Now
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "bookings" && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">My Bookings 📋</h2>
              <div className="flex gap-2">
                {["all", "active", "cancelled"].map((f) => (
                  <button key={f} onClick={() => setBookingStatusFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-semibold capitalize transition
                      ${bookingStatusFilter === f ? "bg-blue-500 text-white" : darkMode ? "bg-gray-700 text-gray-300 hover:bg-gray-600" : "bg-gray-200 text-gray-700 hover:bg-gray-300"}`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredBookings.length === 0 ? (
                <p className="text-gray-500">No bookings found.</p>
              ) : (
                filteredBookings.map((b) => {
                  const today = new Date().toISOString().split("T")[0];
                  const canCancel = b.status === "booked" && b.check_in > today;
                  const alreadyReviewed = reviews.some((r) => Number(r.booking) === Number(b.id));

                  return (
                    <div key={b.id} className={`p-4 rounded-xl shadow ${darkMode ? "bg-gray-800" : "bg-white"}`}>
                      <h3 className="text-lg font-bold">{b.name}</h3>
                      <p className={darkMode ? "text-gray-400" : "text-gray-600"}>Hotel: {b.hotel_name}</p>
                      <p>Check-in: {b.check_in}</p>
                      <p>Check-out: {b.check_out}</p>
                      <p>Days: {b.total_days} nights · Guests: {b.guests} · Rooms: {Math.ceil(b.guests / 2)}</p>
                      <p>Room Price: ₹ {b.price_per_night} · GST: {b.gst}%</p>
                      <p className="text-green-600 font-bold text-lg mt-1">Total: ₹ {b.final_price?.toLocaleString()}</p>
                      <p className={`font-bold ${b.status === "Cancelled" ? "text-gray-500" : "text-green-600"}`}>
                        Status: {getBookingStatus(b)}
                      </p>
                      <button onClick={() => handleCancel(b.id)} disabled={!canCancel}
                        className={`mt-3 w-full py-2 rounded-lg text-white transition ${!canCancel ? "bg-gray-400 cursor-not-allowed" : "bg-red-500 hover:bg-red-600"}`}>
                        {b.status === "cancelled" ? "Already Cancelled ❌" : b.status === "completed" ? "Completed ✅" : "Cancel Booking ❌"}
                      </button>
                      {!alreadyReviewed && b.status === "completed" && (
                        <button onClick={() => { setReviewHotel({ id: b.hotel, name: b.hotel_name, bookingId: b.id }); setShowReviewForm(true); }}
                          className="mt-2 w-full bg-yellow-500 text-white py-2 rounded-lg">
                          ⭐ Write Review
                        </button>
                      )}
                      {alreadyReviewed && <p className="text-green-600 font-semibold mt-2">✅ Reviewed</p>}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {activeTab === "calendar" && <CalendarView bookings={bookings} darkMode={darkMode} />}
        {activeTab === "stats" && (
          <>
            <h2 className="text-2xl font-bold mb-6">📊 Your Stats</h2>
            <StatsSection bookings={bookings} darkMode={darkMode} />
          </>
        )}
      </div>

      {selectedImage && (
        <div className="fixed inset-0 bg-black/80 flex justify-center items-center z-50 cursor-pointer" onClick={() => setSelectedImage(null)}>
          <img src={selectedImage} alt="Hotel" className="max-w-3xl max-h-[80vh] rounded-xl shadow-2xl" />
          <button className="absolute top-4 right-6 text-white text-3xl font-bold" onClick={() => setSelectedImage(null)}>✕</button>
        </div>
      )}

      <ReviewsModal
        hotel={reviewsModalHotel}
        reviews={reviews}
        darkMode={darkMode}
        onClose={() => setReviewsModalHotel(null)}
        onWriteReview={(hotel) => { setReviewHotel(hotel as unknown as ReviewHotel); setShowReviewForm(true); }}
        onAISummary={(hotel) => setAiSummaryHotel(hotel)}
      />

      {aiSummaryHotel && (
        <AISummaryModal hotel={aiSummaryHotel} reviews={reviews} darkMode={darkMode} onClose={() => setAiSummaryHotel(null)} />
      )}

      {selectedHotel && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 p-4">
          <div className={`rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl ${darkMode ? "bg-gray-800 text-white" : "bg-white"}`}>
            <div className="bg-blue-500 p-4">
              <h2 className="text-white text-xl font-bold">Book {selectedHotel.name}</h2>
              <p className="text-blue-100 text-sm">{selectedHotel.city} · ₹{selectedHotel.price_per_night}/night</p>
            </div>
            <div className="p-5 space-y-3">
              <input placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
              <input type="number" placeholder="Guests" min="1" value={guests} onChange={(e) => setGuests(e.target.value)} className={inputCls} />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Check-in</label>
                  <input type="date" value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (e.target.value && checkOut) checkAvailability(e.target.value, checkOut); }} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Check-out</label>
                  <input type="date" value={checkOut} onChange={(e) => { setCheckOut(e.target.value); if (checkIn && e.target.value) checkAvailability(checkIn, e.target.value); }} className={inputCls} />
                </div>
              </div>

              {nights > 0 && guests && (
                <div className={`rounded-xl p-3 text-sm space-y-1.5 ${darkMode ? "bg-gray-700" : "bg-blue-50"}`}>
                  <p className="font-semibold text-blue-500 mb-1">💰 Price Estimate</p>
                  <div className="flex justify-between text-xs">
                    <span className={darkMode ? "text-gray-300" : "text-gray-600"}>Nights × Rooms ({nights} × {rooms})</span>
                    <span className="font-medium">₹ {basePrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className={darkMode ? "text-gray-300" : "text-gray-600"}>GST (18%)</span>
                    <span className="font-medium">₹ {gstAmount.toLocaleString()}</span>
                  </div>
                  <div className={`flex justify-between font-bold text-sm border-t pt-1 mt-1 ${darkMode ? "border-gray-600 text-white" : "border-blue-200 text-blue-700"}`}>
                    <span>Total</span><span>₹ {totalPrice.toLocaleString()}</span>
                  </div>
                </div>
              )}

              {availableRooms !== null && availableRooms > 0 && availableRooms <= 5 && (
                <p className="text-red-600 font-bold animate-pulse text-sm">🔥 Only {availableRooms} rooms left!</p>
              )}
              {availableRooms !== null && availableRooms > 5 && (
                <p className="text-green-600 font-bold text-sm">⚡ {availableRooms} rooms available</p>
              )}
              {availableRooms === 0 && (
                <p className="text-red-600 font-bold text-sm">🚫 Fully Booked — Try different dates</p>
              )}

              <button onClick={handleBooking} disabled={availableRooms === 0}
                className={`w-full py-2.5 rounded-xl text-white font-semibold transition ${availableRooms === 0 ? "bg-gray-400 cursor-not-allowed" : "bg-green-500 hover:bg-green-600"}`}>
                {availableRooms === 0 ? "Sold Out ❌" : "Confirm Booking"}
              </button>
              <button onClick={() => { setSelectedHotel(null); setAvailableRooms(null); setCheckIn(""); setCheckOut(""); setName(""); setGuests(""); }}
                className="w-full bg-gray-400 text-white py-2 rounded-xl hover:bg-gray-500 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <BookingConfirmation booking={confirmedBooking} onClose={() => { setConfirmedBooking(null); toast("Enjoy your stay! 🏨", "success"); }} />

      {showReviewForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-center items-center p-4">
          <div className={`rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden ${darkMode ? "bg-gray-800 text-white" : "bg-white"}`}>
            <div className="bg-yellow-400 p-4">
              <h2 className="text-gray-900 text-xl font-bold">✍️ Review {reviewHotel?.name}</h2>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-sm font-semibold mb-1">Your Name</p>
                <input placeholder="Enter your name" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)}
                  className={`border p-2 w-full rounded-lg ${darkMode ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" : ""}`} />
              </div>
              <div>
                <p className="text-sm font-semibold mb-2">Your Rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span key={i} onClick={() => setReviewRating(i)}
                      className={`cursor-pointer text-3xl transition-transform hover:scale-125 ${i <= reviewRating ? "text-yellow-400" : "text-gray-300"}`}>★</span>
                  ))}
                </div>
              </div>
              <textarea placeholder="Write your review..." value={reviewText} onChange={(e) => setReviewText(e.target.value)}
                rows={4} className={`border p-2 w-full rounded-xl resize-none ${darkMode ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" : ""}`} />
              <div>
                <p className="text-sm font-semibold mb-2">📸 Add a Photo (optional)</p>
                <input type="file" accept="image/*" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) { setReviewPhoto(file); setReviewPhotoPreview(URL.createObjectURL(file)); }
                }} className="text-sm" />
                {reviewPhotoPreview && (
                  <div className="relative mt-2">
                    <img src={reviewPhotoPreview} alt="preview" className="w-full h-32 object-cover rounded-xl" />
                    <button onClick={() => { setReviewPhoto(null); setReviewPhotoPreview(null); }}
                      className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">✕</button>
                  </div>
                )}
              </div>
              <button onClick={async () => {
                if (!reviewerName.trim()) { toast("Please enter your name", "error"); return; }
                if (!reviewRating) { toast("Please select a rating", "error"); return; }
                try {
                  const formData = new FormData();
                  formData.append("hotel", String(reviewHotel!.id));
                  formData.append("booking", String(reviewHotel!.bookingId));
                  formData.append("rating", String(reviewRating));
                  formData.append("comment", reviewText);
                  formData.append("user_name", reviewerName);
                  if (reviewPhoto) formData.append("photo", reviewPhoto);
                  const res = await fetch("http://127.0.0.1:8000/api/review/", { method: "POST", body: formData });
                  if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    toast(errData?.detail || errData?.error || "Failed to submit review", "error");
                    return;
                  }
                  toast("Review submitted! ✅", "success");
                  await fetchReviews();
                  setShowReviewForm(false);
                  setReviewText(""); setReviewRating(0); setReviewPhoto(null); setReviewPhotoPreview(null); setReviewerName("");
                } catch {
                  toast("Failed to submit review", "error");
                }
              }} className="w-full bg-yellow-400 text-gray-900 font-bold py-2.5 rounded-xl hover:bg-yellow-300 transition">
                Submit Review ⭐
              </button>
              <button onClick={() => { setShowReviewForm(false); setReviewPhoto(null); setReviewPhotoPreview(null); setReviewerName(""); }}
                className="w-full bg-gray-400 text-white py-2 rounded-xl hover:bg-gray-500 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <FloatingChatbot hotels={hotels} darkMode={darkMode} />
    </div>
  );
}

export default App;