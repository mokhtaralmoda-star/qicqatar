import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import { Send, ShieldCheck, X } from "lucide-react";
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
          <div style={{ bottom: 100, left: 16, width: 176, maxWidth: "calc(100vw - 32px)", textAlign: "center", lineHeight: "22px" }} className="fixed z-[80] rounded-2xl border border-[#e11d48] bg-white px-4 py-2 text-xs font-bold text-[#e11d48] shadow-xl shadow-[#e11d48]/20 break-words animate-bounce sm:text-sm">
            رسالة جديدة من خدمة العملاء
            <span className="absolute -bottom-1 left-7 h-3 w-3 rotate-45 border border-[#e11d48] bg-white" />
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
            <div
              className="relative flex min-h-[94px] items-center justify-between overflow-hidden bg-[linear-gradient(115deg,#5c73f4_0%,#455fe3_52%,#3045bd_100%)] text-white"
              style={{ padding: "16px 22px 16px 18px", borderBottom: "1px solid rgba(255,255,255,0.16)" }}
            >
              <div className="pointer-events-none absolute -left-[72px] -top-[98px] h-[170px] w-[250px] -rotate-[8deg] rounded-full bg-white/10" />
              <div className="relative z-[1] flex min-w-0 items-center gap-[13px]">
                <div className="flex h-[54px] w-[78px] shrink-0 items-center justify-center rounded-[17px] bg-white shadow-[0_7px_18px_rgba(13,26,97,0.16)]">
                  <img src="/qic-logo.svg" alt="Qic" className="h-8 w-auto" />
                </div>
                <div className="min-w-0">
                  <h3 style={{ marginBottom: 6 }} className="truncate text-[17px] font-bold tracking-[-0.35px]">خدمة عملاء Qic</h3>
                  <span className="flex items-center gap-1.5 text-[11px] text-[#e7ebff]">
                    <i className="h-[7px] w-[7px] rounded-full bg-[#51e0b4] shadow-[0_0_0_3px_rgba(81,224,180,0.16)]" />
                    نحن هنا لمساعدتك
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="إغلاق المحادثة"
                style={{ border: "1px solid rgba(255,255,255,0.3)" }}
                className="relative z-[1] flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-white/[0.12] p-0 text-white transition hover:rotate-[5deg] hover:bg-white/[0.22] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top,#eef1ff_0%,#f8f9ff_48%,#ffffff_100%)]" style={{ padding: 18 }}>
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                  <div style={{ marginBottom: 20 }} className="flex h-20 w-28 items-center justify-center rounded-3xl bg-white shadow-[0_12px_30px_rgba(46,61,180,0.12)]">
                    <img src="/qic-logo.svg" alt="Qic" className="h-8 w-auto opacity-80" />
                  </div>
                  <h4 className="text-base font-bold text-slate-700">مرحباً بك في Qic</h4>
                  <p style={{ marginTop: 8 }} className="text-sm text-slate-500">كيف يمكننا مساعدتك اليوم؟</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.sender === "visitor" ? "justify-start" : "justify-end"}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl text-sm leading-6 shadow-sm ${
                          message.sender === "visitor"
                            ? "rounded-br-md bg-[#4f61ee] text-white shadow-[#4f61ee]/15"
                            : "rounded-bl-md border border-slate-100 bg-white text-slate-700"
                        }`}
                        style={{ padding: "10px 14px", border: message.sender === "admin" ? "1px solid #f1f5f9" : undefined }}
                      >
                        <p className="break-words">{message.text}</p>
                        <p style={{ marginTop: 4 }} className={`text-[10px] ${message.sender === "visitor" ? "text-white/65" : "text-slate-400"}`}>
                          {message.timestamp.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            <div
              className="flex min-h-[78px] items-center gap-2.5 bg-white/[0.98]"
              style={{ padding: "12px 14px 12px 12px", borderTop: "1px solid #edf0f7" }}
            >
              <input
                type="text"
                value={newMessage}
                onChange={(event) => setNewMessage(event.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="اكتب رسالتك هنا..."
                aria-label="اكتب رسالتك"
                style={{ padding: "0 17px", border: "1px solid #e6eaf4" }}
                className="h-12 min-w-0 flex-1 rounded-2xl bg-[#fafbfe] text-right text-[13px] text-[#24345f] outline-none transition placeholder:text-[#aeb7ca] focus:bg-white focus:shadow-[0_0_0_4px_rgba(72,93,207,0.1)]"
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={!newMessage.trim()}
                aria-label="إرسال الرسالة"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[#536be1] text-white shadow-[0_7px_14px_rgba(61,83,201,0.2)] transition hover:-translate-y-px hover:bg-[#3c55cc] hover:shadow-[0_9px_18px_rgba(61,83,201,0.28)] disabled:cursor-not-allowed"
              >
                <Send className="h-[18px] w-[18px]" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-[5px] bg-white text-[9px] text-[#9aa6bc]" style={{ paddingBottom: 14 }}>
              <ShieldCheck className="h-[13px] w-[13px]" />
              رد عليك خلال دقائق في أوقات العمل
            </div>
          </div>
        </div>
      )}
    </>
  );
}
