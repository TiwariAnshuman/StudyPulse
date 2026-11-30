// StudyPulse logo mark, used in the sidebar, login and registration pages.

export default function Brand({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src="/LOGO.PNG.png"
        alt="StudyPulse"
        className="h-9 w-9 object-contain"
      />

      <span className="text-lg font-semibold tracking-tight text-ink">
        StudyPulse
      </span>
    </span>
  );
}