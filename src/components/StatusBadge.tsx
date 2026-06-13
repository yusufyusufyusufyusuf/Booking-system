const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-brand-100 text-brand-700",
  CANCELLED: "bg-red-100 text-red-700",
  COMPLETED: "bg-slate-200 text-slate-700",
  UNPAID: "bg-amber-100 text-amber-700",
  PAID: "bg-brand-100 text-brand-700",
  REFUNDED: "bg-purple-100 text-purple-700",
  FAILED: "bg-red-100 text-red-700",
};

export function StatusBadge({
  status,
  paymentStatus,
}: {
  status: string;
  paymentStatus?: string;
}) {
  return (
    <div className="flex flex-col items-end gap-1">
      <span className={`badge ${statusStyles[status] || "bg-slate-100 text-slate-600"}`}>
        {status}
      </span>
      {paymentStatus && paymentStatus !== "UNPAID" && (
        <span className={`badge ${statusStyles[paymentStatus] || "bg-slate-100 text-slate-600"}`}>
          {paymentStatus}
        </span>
      )}
    </div>
  );
}
