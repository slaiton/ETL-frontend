import { useState, type CSSProperties } from "react";
import axios from "axios";
import { getCertificateInvoicePdf } from "../../../api/certificates";
import { C } from "../../../shared/styles/ui";

function invoiceError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 404) return "Factura no disponible para este certificado.";
    if (error.response?.status === 502) return "Factus no está disponible. Intenta nuevamente.";
    if (error.response?.status === 504) return "Factus tardó demasiado en responder. Intenta nuevamente.";
  }
  return "No fue posible descargar la factura. Intenta nuevamente.";
}

export default function InvoiceDownloadButton({ certificateId, buttonStyle }: {
  certificateId: number;
  buttonStyle: CSSProperties;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const download = async () => {
    if (loading) return;
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const pdf = await getCertificateInvoicePdf(certificateId);
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = `factura-certificado-${certificateId}.pdf`;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setMessage("Descarga iniciada.");
    } catch (err) {
      setError(invoiceError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 5 }}>
      <button
        type="button"
        style={buttonStyle}
        disabled={loading}
        aria-busy={loading}
        aria-label={`Descargar factura del certificado ${certificateId}`}
        onClick={download}
      >
        {loading ? "Descargando..." : "Descargar factura"}
      </button>
      {message && <span role="status" style={{ fontSize: 12, color: C.success }}>{message}</span>}
      {error && <span role="alert" style={{ fontSize: 12, color: C.danger, maxWidth: 220, whiteSpace: "normal" }}>{error}</span>}
    </div>
  );
}
