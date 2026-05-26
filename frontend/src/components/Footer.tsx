export function Footer() {
  return (
    <footer className="w-full py-16 px-4 md:px-20 flex flex-col items-center gap-6 border-t border-outline-variant/20 bg-surface-container-lowest">
      <div className="text-headline-md font-bold text-on-surface opacity-60">DRAMA STAR</div>
      <div className="flex flex-wrap justify-center gap-6">
        {["이용약관", "개인정보처리방침", "문의하기"].map((item) => (
          <a
            key={item}
            href="#"
            className="text-on-surface-variant hover:text-tertiary transition-colors text-label-sm font-semibold"
          >
            {item}
          </a>
        ))}
      </div>
      <p className="text-body-md text-on-surface-variant/50">
        © 2026 DRAMA STAR. Blockchain-based Drama Ranking Service.
      </p>
    </footer>
  );
}
