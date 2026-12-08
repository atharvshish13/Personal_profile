import Certificates from "@/components/Certificates";

export default function CertificatesPage() {
  return (
    <>
      <a
        href="/"
        style={{
          position: 'fixed',
          top: 20,
          left: 20,
          zIndex: 11000,
          color: 'var(--text)',
          fontSize: 14,
          fontWeight: 600,
          textDecoration: 'none',
        }}
      >
        ← Back to studio
      </a>
      <Certificates />
    </>
  );
}
