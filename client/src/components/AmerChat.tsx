import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { socket, visitor } from "@/lib/store";

interface Message {
  id: string;
  text: string;
  sender: "visitor" | "admin";
  timestamp: Date;
}

export default function AmerChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [hasNewAdminMessage, setHasNewAdminMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    audioRef.current = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleAkAHIveli8QABmT6NmTQgAAE5Hv4pVGAAAOjvDknEsAAAmK8OWgUAAABYbw5qRUAAABgvDnp1gAAP198OsA");
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isOpen) setHasNewAdminMessage(false);
  }, [isOpen]);

  useEffect(() => {
    const handleAdminMessage = (data: { message: string; timestamp: string }) => {
      const newMsg: Message = {
        id: Date.now().toString(),
        text: data.message,
        sender: "admin",
        timestamp: new Date(data.timestamp),
      };
      setMessages((prev) => [...prev, newMsg]);

      if (!isOpenRef.current) {
        setHasNewAdminMessage(true);
        audioRef.current?.play().catch(() => {});
      }
    };

    socket.value.on("chat:fromAdmin", handleAdminMessage);

    return () => {
      socket.value.off("chat:fromAdmin", handleAdminMessage);
    };
  }, []);

  const sendMessage = () => {
    const messageText = newMessage.trim();
    if (!messageText) return;

    const message: Message = {
      id: Date.now().toString(),
      text: messageText,
      sender: "visitor",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, message]);
    socket.value.emit("chat:fromVisitor", {
      visitorSocketId: visitor.value.socketId,
      message: messageText,
      timestamp: new Date().toISOString(),
    });
    setNewMessage("");
  };

  const handleKeyPress = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <div className="fixed left-4 bottom-4 md:left-6 md:bottom-6 z-[60]" dir="rtl">
        {hasNewAdminMessage && (
          <div className="absolute bottom-[calc(100%+12px)] left-0 rounded-2xl bg-[#2638c8] px-4 py-2 text-sm font-bold text-white shadow-xl shadow-[#2638c8]/25 whitespace-nowrap animate-bounce">
            رسالة جديدة من خدمة العملاء
            <span className="absolute -bottom-1 left-7 h-3 w-3 rotate-45 bg-[#2638c8]" />
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="فتح خدمة عملاء Qic"
          className="group flex h-16 min-w-[92px] items-center justify-center rounded-2xl border border-white/80 bg-white px-3 shadow-[0_12px_32px_rgba(35,56,200,0.28)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(35,56,200,0.38)]"
        >
          <img src="/qic-logo.svg" alt="Qic" className="h-8 w-auto transition duration-300 group-hover:scale-105" />
          <span className="sr-only">خدمة العملاء</span>
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="flex h-[min(640px,calc(100vh-32px))] w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-white/80 bg-[#f7f9ff] shadow-[0_28px_80px_rgba(15,23,80,0.35)]"
            onClick={(event) => event.stopPropagation()}
            dir="rtl"
          >
            <div className="relative min-h-[108px] overflow-hidden border-b border-white/20 bg-gradient-to-br from-[#293cc8] via-[#4f61ee] to-[#6c7dff] px-6 py-5 text-white">
              <div className="absolute -left-10 -top-14 h-36 w-36 rounded-full bg-white/10" />
              <div className="absolute -right-14 bottom-[-70px] h-44 w-44 rounded-full bg-[#14228c]/25" />
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-[22px] bg-white px-2 shadow-lg shadow-[#14228c]/20">
                    <img src="/qic-logo.svg" alt="Qic" className="h-10 w-auto" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-[18px] font-bold leading-5">خدمة عملاء Qic</h3>
                    <div className="mt-1.5 flex items-center gap-1.5 text-sm text-white/80">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgba(167,243,208,0.18)]" />
                      نحن هنا لمساعدتك
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="إغلاق المحادثة"
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/40 bg-white/15 p-0 text-white transition hover:bg-white/25 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top,#eef1ff_0%,#f8f9ff_48%,#ffffff_100%)] p-4 sm:p-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                  <div className="mb-5 flex h-20 w-28 items-center justify-center rounded-3xl bg-white shadow-[0_12px_30px_rgba(46,61,180,0.12)]">
                    <img src="/qic-logo.svg" alt="Qic" className="h-8 w-auto opacity-80" />
                  </div>
                  <h4 className="text-base font-bold text-slate-700">مرحباً بك في Qic</h4>
                  <p className="mt-2 text-sm text-slate-500">كيف يمكننا مساعدتك اليوم؟</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.sender === "visitor" ? "justify-start" : "justify-end"}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                          message.sender === "visitor"
                            ? "rounded-br-md bg-[#4f61ee] text-white shadow-[#4f61ee]/15"
                            : "rounded-bl-md border border-slate-100 bg-white text-slate-700"
                        }`}
                      >
                        <p>{message.text}</p>
                        <p className={`mt-1 text-[10px] ${message.sender === "visitor" ? "text-white/65" : "text-slate-400"}`}>
                          {message.timestamp.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            <div className="border-t border-[#edf0f6] bg-white px-4 py-4 sm:px-5 sm:py-5">
              <div className="flex items-center gap-2 rounded-[22px] border border-[#e1e6f1] bg-[#f8faff] p-2.5 transition focus-within:border-[#4f61ee] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#4f61ee]/10">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(event) => setNewMessage(event.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="اكتب رسالتك..."
                  aria-label="اكتب رسالتك"
                  className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={sendMessage}
                  disabled={!newMessage.trim()}
                  aria-label="إرسال الرسالة"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5d76ed] to-[#4962d7] text-white shadow-md shadow-[#4f61ee]/25 transition hover:from-[#526be1] hover:to-[#3c55cc] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-2 flex items-center justify-center gap-1 text-center text-[10px] text-slate-400">
                <MessageCircle className="h-3 w-3" />
                نرد عليك في أقرب وقت
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
