import './seva-dan-banner.css';
import { ThemePanelBannerImage } from './ThemePanelBannerImage';

const sevaDanBannerPath = '/visuals/seva-dan-banner-user.jpg';
const sevaDanBannerOverlayPath = '/visuals/seva-dan-banner-title-panel-theme-overlay.webp';

export function SevaDanPage() {
  return (
    <>
      <section className="seva-dan-banner" aria-label="Seva/Dan banner">
        <h1 className="seva-dan-banner__heading">Seva/Dan</h1>
        <ThemePanelBannerImage
          src={sevaDanBannerPath}
          overlaySrc={sevaDanBannerOverlayPath}
          alt="User-supplied Seva/Dan banner artwork."
          width={2048}
          height={1152}
          fetchPriority="high"
        />
      </section>
      <section className="section" aria-label="Seva/Dan">
        <div className="wrap">
          <div className="story-card" lang="bn">
            <p>আধ্যাত্মিক যাত্রায় 'সেবা' এবং 'দান' কেবল কিছু নিয়ম পালনের আচার নয়, বরং এগুলো অন্তরের পবিত্রতা অর্জনের এবং পরমাত্মার সঙ্গে সংযোগ স্থাপনের মূল চাবিকাঠি। আমাদের এই ডিজিটাল প্ল্যাটফর্মের মাধ্যমে দেশ-বিদেশের যে প্রান্ত থেকেই আপনি পূজা, হোম, যজ্ঞ বা বৈদিক-তান্ত্রিক অনুুষ্ঠান সম্পন্ন করুন না কেন, মনে রাখবেন—দান ও সেবা ছাড়া কোনো আধ্যাত্মিক সিদ্ধি বা পূর্ণ ফললাভ সম্ভব নয়।</p>
            <p>"দান শুধু দেওয়া নয়, বরং সঠিক পন্থায় এবং বিশুদ্ধ চিত্তে অর্পণ করার নামই প্রকৃত দান।"</p>
            <p>​তাই, কেবল অনুদান প্রদান করাই যথেষ্ট নয়; দানের সঠিক অর্থ, তার নিয়ম এবং আধ্যাত্মিক তাৎপর্য জানা প্রতিটি সাধক ও ভক্তের জন্য অত্যন্ত জরুরি। এই প্ল্যাটফর্মটি একটি পবিত্র সেবামূলক প্রতিষ্ঠান হিসেবে আপনাদের সেই সঠিক পথ প্রদর্শন করতে এবং আপনাদের পুণ্য অর্জনে পরম সহায়ক হতে বদ্ধপরিকর। আসুন, সঠিক পন্থায় সেবা ও দানে ব্রতী হয়ে আমাদের জীবনকে ধন্য করি।</p>
          </div>
        </div>
      </section>
    </>
  );
}
