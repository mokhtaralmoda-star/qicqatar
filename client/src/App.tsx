import { FormEvent, useState } from 'react';
import {
  Bell,
  Bot,
  CarFront,
  CheckCircle2,
  ChevronLeft,
  HeartPulse,
  Home,
  Menu,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

type Message = {
  id: number;
  content: string;
  sender: 'agent' | 'user';
};

const serviceCards = [
  { title: 'تأمين السيارات', detail: 'حماية أسهل لسيارتك', icon: CarFront, tone: 'blue' },
  { title: 'التأمين الصحي', detail: 'رعاية تهمك', icon: HeartPulse, tone: 'mint' },
  { title: 'تأمين المنزل', detail: 'أمان لكل لحظة', icon: Home, tone: 'sand' },
];

function App() {
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      content: 'مرحبًا بك في QIC، كيف يمكننا مساعدتك اليوم؟',
      sender: 'agent',
    },
  ]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      return;
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      { id: Date.now(), content: trimmedMessage, sender: 'user' },
      {
        id: Date.now() + 1,
        content: 'شكرًا لتواصلك معنا. سيقوم فريقنا بالرد عليك قريبًا.',
        sender: 'agent',
      },
    ]);
    setMessage('');
  };

  return (
    <main className="app-shell" dir="rtl">
      <div className="site-page">
        <header className="site-header">
          <div className="header-inner">
            <button className="mobile-menu" aria-label="فتح القائمة">
              <Menu size={21} />
            </button>
            <a className="brand" href="#top" aria-label="QIC الرئيسية">
              <span className="brand-mark">QIC</span>
              <span className="brand-name">شركة قطر للتأمين</span>
            </a>
            <nav className="main-nav" aria-label="التنقل الرئيسي">
              <a href="#services">منتجاتنا</a>
              <a href="#claims">المطالبات</a>
              <a href="#about">عن QIC</a>
              <a href="#support">مركز المساعدة</a>
            </nav>
            <div className="header-actions">
              <button className="icon-button" aria-label="الإشعارات">
                <Bell size={19} />
                <span className="notification-dot" />
              </button>
              <button className="language-button">العربية</button>
              <button className="account-button">تسجيل الدخول</button>
            </div>
          </div>
        </header>

        <section className="hero-section" id="top">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={15} /> حماية أبسط، حياة أفضل</span>
            <h1>نحمي ما يهمك<br /><strong>في كل خطوة</strong></h1>
            <p>حلول تأمينية مرنة تمنحك راحة البال، اليوم وكل يوم.</p>
            <div className="hero-actions">
              <button className="primary-button">اكتشف منتجاتنا <ChevronLeft size={18} /></button>
              <button className="text-button"><Phone size={17} /> تحدث معنا</button>
            </div>
            <div className="trust-line"><CheckCircle2 size={17} /> أكثر من 60 عامًا من الثقة</div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-card art-card-top"><ShieldCheck size={25} /><span>حماية موثوقة</span></div>
            <div className="art-person"><div className="person-head" /><div className="person-body" /></div>
            <div className="art-card art-card-bottom"><span className="mini-number">+60</span><span>عامًا من الخبرة</span></div>
          </div>
        </section>

        <section className="services-section" id="services">
          <div className="section-heading">
            <div><span className="section-kicker">خدمات مصممة لك</span><h2>اختر الحماية التي تناسبك</h2></div>
            <a href="#all-services">عرض كل الخدمات <ChevronLeft size={17} /></a>
          </div>
          <div className="service-grid">
            {serviceCards.map(({ title, detail, icon: Icon, tone }) => (
              <article className={`service-card ${tone}`} key={title}>
                <div className="service-icon"><Icon size={25} /></div>
                <div><h3>{title}</h3><p>{detail}</p></div>
                <ChevronLeft className="service-arrow" size={19} />
              </article>
            ))}
          </div>
        </section>

        <section className="support-banner" id="support">
          <div className="support-icon"><MessageCircle size={23} /></div>
          <div><span>نحن هنا لمساعدتك</span><strong>كل إجابة تبدأ بسؤال</strong></div>
          <button className="support-button" onClick={() => setIsChatOpen(true)}>ابدأ محادثة</button>
        </section>

        <footer className="site-footer">
          <span>© 2025 QIC. جميع الحقوق محفوظة.</span>
          <div><a href="#privacy">الخصوصية</a><a href="#terms">الشروط والأحكام</a></div>
        </footer>
      </div>

      {isChatOpen && (
        <div className="chat-layer" role="presentation">
          <div className="chat-window" role="dialog" aria-modal="true" aria-labelledby="chat-title">
            <div className="chat-header">
              <div className="chat-header-copy">
                <div className="chat-avatar"><span className="qic-symbol">QIC</span></div>
                <div>
                  <h2 id="chat-title">خدمة عملاء QIC</h2>
                  <span className="online-status"><i /> نحن هنا لمساعدتك</span>
                </div>
              </div>
              <button className="chat-close" onClick={() => setIsChatOpen(false)} aria-label="إغلاق المحادثة"><X size={20} /></button>
            </div>

            <div className="chat-content" aria-live="polite">
              <div className="chat-welcome">
                <div className="welcome-logo"><span className="qic-symbol">QIC</span></div>
                <h3>مرحبًا بك في QIC</h3>
                <p>كيف يمكننا مساعدتك اليوم؟</p>
              </div>
              <div className="chat-messages">
                {messages.map((item) => (
                  <div className={`message-row ${item.sender}`} key={item.id}>
                    {item.sender === 'agent' && <div className="message-agent-icon"><Bot size={14} /></div>}
                    <p>{item.content}</p>
                  </div>
                ))}
              </div>
              <div className="quick-replies">
                <button onClick={() => setMessage('أرغب في معرفة المزيد عن التأمين')} >معلومات عن التأمين</button>
                <button onClick={() => setMessage('أحتاج مساعدة في المطالبة')}>مساعدة في مطالبة</button>
              </div>
            </div>

            <form className="chat-composer" onSubmit={handleSubmit}>
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="اكتب رسالتك هنا..."
                aria-label="رسالتك"
              />
              <button type="submit" aria-label="إرسال الرسالة"><Send size={18} /></button>
            </form>
            <div className="chat-footnote"><ShieldCheck size={13} /> رد عليك خلال دقائق في أوقات العمل</div>
          </div>
        </div>
      )}

      {!isChatOpen && (
        <button className="floating-chat" onClick={() => setIsChatOpen(true)} aria-label="فتح خدمة العملاء">
          <MessageCircle size={23} />
          <span>تحدث معنا</span>
        </button>
      )}
    </main>
  );
}

export default App;
