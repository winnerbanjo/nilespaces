import React, { useState, useEffect } from 'react';
import { CreditCard, Download, Clock, CheckCircle2, AlertCircle, RefreshCw, ArrowUpRight, ShieldCheck, FileText } from 'lucide-react';
import { apiRequest } from '../../api';

export default function BillingTab() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [refundCases, setRefundCases] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const fetchBilling = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/billing/summary');
      setInvoices(data.invoices || []);
      setPendingOrders(data.pendingOrders || []);
      setRefundCases(data.refundCases || []);
    } catch (err) {
      console.error('Failed to load billing summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBilling();
  }, []);

  const formatNaira = (amt) => {
    return `₦${Number(amt || 0).toLocaleString('en-NG')}`;
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-500">
        <RefreshCw className="w-7 h-7 animate-spin mx-auto text-cobalt mb-3" />
        <p className="text-sm font-medium">Loading billing records & receipts…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Info Banner */}
      <div className="p-4 sm:p-5 bg-white border border-[#FFEED9] rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink">Invoices, Receipts & Payments</h2>
          <p className="text-xs text-ink-500 mt-0.5">
            All payments are processed securely in Nigerian Naira (₦) through Paystack.
          </p>
        </div>
        <button
          onClick={fetchBilling}
          className="px-3.5 py-2 border border-[#FFEED9] hover:bg-[#FFEED9]/40 rounded-xl text-xs font-semibold text-ink flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh records</span>
        </button>
      </div>

      {/* Distinction Guide: Payment Received vs Service Activated */}
      <div className="p-4 bg-cobalt-50/60 border border-cobalt/20 rounded-2xl flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-cobalt shrink-0 mt-0.5" />
        <div className="text-xs text-ink-700 leading-relaxed space-y-1">
          <p className="font-bold text-ink">Understanding your payment status</p>
          <p>
            <span className="font-semibold text-cobalt">1. Payment Received:</span> Paystack confirms receipt of your Naira transfer or card charge.
          </p>
          <p>
            <span className="font-semibold text-cobalt">2. Service Activated:</span> The registry (NiRA / ICANN) completes domain registration or cPanel sets up your server space. If registry fulfillment ever encounters an upstream delay, your funds are 100% protected and eligible for instant reversal.
          </p>
        </div>
      </div>

      {/* Pending Orders Notice (if any) */}
      {pendingOrders.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>Orders In Progress ({pendingOrders.length})</span>
          </h3>
          <div className="space-y-2">
            {pendingOrders.map((order) => (
              <div
                key={order.id}
                className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">{order.reference}</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold rounded-md text-[10px]">
                      {order.status === 'paid_confirming' ? 'Payment Verified · Provisioning' : 'Awaiting Payment'}
                    </span>
                  </div>
                  <p className="text-ink-600 mt-1">
                    Item: <span className="font-semibold text-ink">{order.domain_name}</span> ({order.years} yr) · {formatNaira(order.amount_ngn)}
                  </p>
                  <p className="text-[11px] text-ink-500 mt-0.5">
                    Paystack Ref: {order.paystack_reference || 'Pending'}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[11px] text-amber-900 font-medium block">
                    {order.status === 'paid_confirming'
                      ? 'Communicating with registry...'
                      : 'Complete checkout to activate'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invoices & Receipts Table */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-cobalt" />
          <span>Completed Invoices & Receipts</span>
        </h3>

        {invoices.length === 0 ? (
          <div className="p-8 bg-white border border-[#FFEED9] rounded-2xl text-center text-ink-500 text-xs">
            No completed invoices yet. Invoices appear here automatically as soon as an order is completed.
          </div>
        ) : (
          <div className="bg-white border border-[#FFEED9] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100/60 border-b border-[#FFEED9] text-[11px] font-bold text-ink uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Service Status</th>
                    <th className="py-3 px-4 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FFEED9]/60">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-cream-50/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-ink">
                        {inv.invoice_number}
                      </td>
                      <td className="py-3 px-4 text-ink-600 whitespace-nowrap">
                        {new Date(inv.created_at).toLocaleDateString('en-NG', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 font-medium text-ink">
                        {inv.description}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-ink tabular-nums">
                        {formatNaira(inv.amount_ngn)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded-md text-[10px] border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Paid</span>
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {inv.order_status === 'active' || inv.order_status === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 font-semibold rounded-md text-[10px]">
                            Activated
                          </span>
                        ) : inv.refund_status === 'refunded' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 font-semibold rounded-md text-[10px]">
                            Refunded (100%)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 font-semibold rounded-md text-[10px]">
                            Provisioned
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedReceipt(inv)}
                          className="px-2.5 py-1 text-cobalt hover:bg-cobalt-50 font-bold rounded-lg transition-colors inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Refund Cases Tracker */}
      {refundCases.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
            <RefreshCw className="w-4 h-4 text-purple-600" />
            <span>Refund & Resolution Records ({refundCases.length})</span>
          </h3>

          <div className="space-y-2">
            {refundCases.map((rc) => (
              <div
                key={rc.id}
                className="p-4 bg-purple-50/60 border border-purple-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">{rc.case_number}</span>
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 font-bold rounded-md text-[10px] capitalize">
                      {rc.resolution_status || rc.status}
                    </span>
                  </div>
                  <p className="text-ink-700 mt-1">
                    <span className="font-semibold text-ink">Reason:</span> {rc.reason || 'Registry conflict / reserved domain'}
                  </p>
                  <p className="text-[11px] text-ink-500 mt-0.5">
                    Amount: <strong className="text-ink">{formatNaira(rc.amount_ngn)}</strong> · Paystack Reversal Ref: {rc.paystack_refund_id || 'Instant Naira Reversal'}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[11px] text-purple-900 font-semibold block">
                    100% Refund Completed
                  </span>
                  <span className="text-[10px] text-ink-500 block">
                    Funds returned to source account
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#FFEED9] relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-6 border-b border-[#FFEED9]">
              <div>
                <img src="/nilespace-logo.png" alt="Nile Space" className="h-11 w-auto mb-2 object-contain" />
                <span className="text-xs text-ink-500 block">Nile Africa Technologies Ltd</span>
                <span className="text-[11px] text-ink-400">RC 1892301 · Lagos, Nigeria</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  PAYMENT RECEIPT
                </span>
                <span className="block font-mono text-xs font-bold text-ink mt-2">
                  {selectedReceipt.invoice_number}
                </span>
                <span className="text-[11px] text-ink-500 block">
                  {new Date(selectedReceipt.created_at).toLocaleDateString('en-NG', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            <div className="py-6 space-y-4 text-xs">
              <div className="p-3.5 bg-cream-50 rounded-xl space-y-1">
                <span className="text-[10px] uppercase font-bold text-ink-400 block tracking-wider">
                  Billed Item
                </span>
                <div className="font-bold text-ink text-sm">{selectedReceipt.description}</div>
                <div className="text-ink-600 text-[11px]">
                  Order Ref: <span className="font-mono">{selectedReceipt.order_reference || 'N/A'}</span>
                </div>
                {selectedReceipt.paystack_reference && (
                  <div className="text-ink-600 text-[11px]">
                    Paystack Ref: <span className="font-mono">{selectedReceipt.paystack_reference}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center py-2 border-b border-[#FFEED9] text-ink-600">
                <span>Subtotal</span>
                <span>{formatNaira(selectedReceipt.amount_ngn)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[#FFEED9] text-ink-600">
                <span>VAT & Registry Surcharges (Included)</span>
                <span>₦0</span>
              </div>
              <div className="flex justify-between items-center pt-2 text-base font-extrabold text-ink">
                <span>Total Paid (NGN)</span>
                <span className="text-cobalt">{formatNaira(selectedReceipt.amount_ngn)}</span>
              </div>
            </div>

            <div className="pt-6 border-t border-[#FFEED9] flex items-center justify-between gap-3">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 border border-[#FFEED9] hover:bg-cream-100 rounded-xl text-xs font-semibold text-ink flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print receipt</span>
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-5 py-2 bg-ink text-white hover:bg-ink-900 rounded-xl text-xs font-bold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
